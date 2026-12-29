import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createRequire } from 'node:module';
import nodeModule from '../dist/nodes/Tapline/Tapline.node.js';
import requestModule from '../dist/nodes/Tapline/buildRequest.js';
import recordsModule from '../dist/nodes/Tapline/fetchRecords.js';
import resourcesModule from '../dist/nodes/Tapline/resources/index.js';
import codex from '../nodes/Tapline/Tapline.node.json' with { type: 'json' };

const { NodeApiError } = createRequire(import.meta.url)('n8n-workflow');
const { Tapline } = nodeModule;
const { buildRequest } = requestModule;
const { fetchRecords } = recordsModule;
const { endpoints } = resourcesModule;
const { properties } = new Tapline().description;

function buildContext({ parameters, respond, continueOnFail = false }) {
	const requests = [];
	return {
		requests,
		getInputData: () => parameters.map(() => ({ json: {} })),
		getNode: () => ({ name: 'Tapline', type: 'tapline', typeVersion: 1 }),
		continueOnFail: () => continueOnFail,
		getNodeParameter: (path, index, fallback) => {
			const value =
				path
					.split('.')
					.reduce((parent, key) => parent?.[key], {
						authentication: 'apiKey',
						...parameters[index],
					}) ?? fallback;
			if (value === undefined) throw new Error(`Could not get parameter "${path}"`);
			return value;
		},
		helpers: {
			httpRequestWithAuthentication: async function (credential, options) {
				requests.push({ credential, ...options });
				try {
					return await respond(options);
				} catch (error) {
					throw new NodeApiError({ name: 'Tapline', type: 'tapline', typeVersion: 1 }, error);
				}
			},
		},
	};
}

const runNode = async (context) => (await new Tapline().execute.call(context))[0];

test('sends path, date and list inputs in the form the API expects', () => {
	const endpoint = {
		method: 'GET',
		path: '/v1/places/{id}',
		parameters: {
			id: { in: 'path' },
			day: { in: 'query', isDate: true },
			tags: { in: 'query', list: 'joined' },
			sites: { in: 'query', list: 'repeated' },
			empty: { in: 'query' },
		},
	};
	assert.deepEqual(
		buildRequest(endpoint, {
			id: '0x1:0x2/3',
			day: '2027-01-05T00:00:00.000Z',
			tags: ['hd', '4k'],
			sites: 'facebook, instagram',
			empty: '',
		}),
		{
			method: 'GET',
			path: '/v1/places/0x1%3A0x2%2F3',
			query: { day: '2027-01-05', tags: 'hd,4k', sites: ['facebook', 'instagram'] },
		},
	);
});

test('follows cursors until the limit and asks only for the records still needed', async () => {
	const pages = {
		first: { results: [1, 2, 3], pagination: { next_cursor: 'second' } },
		second: { results: [4, 5, 6], pagination: { next_cursor: 'third' } },
	};
	const queries = [];
	const records = await fetchRecords(
		{
			records: 'results',
			paging: { parameter: 'cursor', nextField: 'pagination.next_cursor' },
			pageSize: { parameter: 'limit', maximum: 3 },
		},
		{ method: 'GET', path: '/v1/x', query: { query: 'a' } },
		5,
		async ({ query }) => {
			queries.push(query);
			return pages[query.cursor ?? 'first'];
		},
	);
	assert.deepEqual(records, [1, 2, 3, 4, 5]);
	assert.deepEqual(queries, [
		{ query: 'a', limit: 3 },
		{ query: 'a', cursor: 'second', limit: 2 },
	]);
});

test('stops when the API says there is no more, or repeats a cursor', async () => {
	const fetchAll = async (paging, respond) => {
		let calls = 0;
		await fetchRecords(
			{ records: 'videos', paging },
			{ method: 'GET', path: '/v1/x', query: {} },
			Number.POSITIVE_INFINITY,
			async ({ query }) => respond(query, ++calls),
		);
		return calls;
	};
	const byCursor = { parameter: 'cursor', nextField: 'cursor' };
	assert.equal(await fetchAll(byCursor, () => ({ videos: [1], cursor: 20, has_more: false })), 1);
	assert.equal(await fetchAll(byCursor, () => ({ videos: [1], cursor: 20, has_more: true })), 2);
	assert.equal(
		await fetchAll({ parameter: 'page', hasMoreField: 'hasNextPage' }, ({ page = 1 }) => ({
			videos: [1],
			hasNextPage: page < 3,
		})),
		3,
	);
});

test('returns one simplified item per record, linked to its input item', async () => {
	const context = buildContext({
		parameters: [
			{ resource: 'tiktok', operation: 'searchUsers', query: 'a', simplify: true, limit: 1 },
			{ resource: 'tiktok', operation: 'searchUsers', query: 'b', simplify: true, limit: 1 },
		],
		respond: ({ qs }) => ({ users: [{ unique_id: qs.query, covers: [] }, {}], has_more: true }),
	});
	const items = await runNode(context);
	assert.deepEqual(
		items.map(({ json, pairedItem }) => [json.unique_id, pairedItem.item]),
		[
			['a', 0],
			['b', 1],
		],
	);
	assert.equal('covers' in items[0].json, false);
	assert.equal(context.requests[0].credential, 'taplineApi');
	assert.equal(context.requests[0].headers['X-Tapline-Client'], 'n8n');
});

test('never sends the API key to another host', async () => {
	for (const path of ['https://example.com/v1/x', '//example.com/v1/x', '/v1/../admin', '/docs']) {
		const context = buildContext({
			parameters: [{ resource: 'anyEndpoint', operation: 'sendRequest', method: 'GET', path }],
			respond: () => ({}),
		});
		await assert.rejects(runNode(context), /is not a Tapline API path/);
		assert.equal(context.requests.length, 0);
	}
});

test('shows the API message and the next step when a request is refused', async () => {
	const refuse = (status, data) => () => {
		throw Object.assign(new Error(`status ${status}`), {
			httpCode: String(status),
			response: { status, data },
		});
	};
	const parameters = [{ resource: 'tiktok', operation: 'getProfile', handle: 'nasa' }];
	await assert.rejects(
		runNode(buildContext({ parameters, respond: refuse(402, { message: 'Out of credits.' }) })),
		{ message: 'Out of credits.', httpCode: '402', description: /Add credits/ },
	);
	const details = [{ loc: ['query', 'handle'], msg: 'Send a handle' }];
	await assert.rejects(
		runNode(buildContext({ parameters, respond: refuse(422, { message: 'Invalid.', details }) })),
		{ message: 'Invalid.', description: 'handle: Send a handle' },
	);
	const items = await runNode(
		buildContext({
			parameters,
			respond: refuse(404, { message: 'Not found.' }),
			continueOnFail: true,
		}),
	);
	assert.deepEqual(items, [{ json: { error: 'Not found.' }, pairedItem: { item: 0 } }]);
});

test('every operation has an endpoint and a field for each of its parameters', () => {
	const isShown = ({ displayOptions }, resource, operation) =>
		displayOptions?.show.resource?.includes(resource) &&
		displayOptions.show.operation?.includes(operation);
	for (const [resource, operations] of Object.entries(endpoints)) {
		const { options } = properties.find(
			({ name, displayOptions }) =>
				name === 'operation' && displayOptions.show.resource.includes(resource),
		);
		assert.deepEqual(options.map(({ value }) => value).sort(), Object.keys(operations).sort());
		for (const [operation, { path, parameters }] of Object.entries(operations)) {
			const fields = properties.filter((property) => isShown(property, resource, operation));
			const names = fields.flatMap((field) =>
				field.type === 'collection' ? field.options.map(({ name }) => name) : [field.name],
			);
			const missing = Object.keys(parameters).filter((name) => !names.includes(name));
			assert.deepEqual(missing, [], path);
		}
	}
});

test('search aliases name only what the node offers', () => {
	const text = JSON.stringify(properties).toLowerCase();
	const general = [
		'scraper',
		'scraping',
		'search',
		'serp',
		'data',
		'meta',
		'google',
		'real',
		'estate',
		'lead',
		'leads',
		'generation',
	];
	const words = codex.alias.flatMap((alias) => alias.toLowerCase().split(' '));
	const isOffered = (word) => text.includes(word) || text.includes(word.replace(/s$/, ''));
	const unknown = words.filter((word) => !general.includes(word) && !isOffered(word));
	assert.deepEqual(unknown, []);
});

test('the package has no runtime dependencies', () => {
	const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url)));
	assert.equal(manifest.dependencies, undefined);
});

test('returns every kind of spotify result with its own fields', async () => {
	const playlist = { entity_type: 'playlist', playlist: { name: 'Jazz Classics' }, track: null };
	const search = async (response) => {
		const parameters = [
			{
				resource: 'spotify',
				operation: 'searchCatalog',
				query: 'jazz',
				returnAll: true,
				simplify: true,
			},
		];
		const context = buildContext({ parameters, respond: () => response });
		const items = await runNode(context);
		assert.equal(context.requests[0].qs.limit, 50);
		return items.map(({ json }) => json);
	};
	assert.deepEqual(await search({ top_results: [playlist], tracks: [{ name: 'So What' }] }), [
		playlist,
	]);
	assert.deepEqual(await search({ top_results: null, genres: [{ name: 'Jazz' }] }), [
		{ name: 'Jazz' },
	]);
});

test('sends the request with the credential the user chose', async () => {
	const parameters = ['oAuth2', 'apiKey'].map((authentication) => ({
		resource: 'account',
		operation: 'getCreditBalance',
		authentication,
	}));
	const context = buildContext({ parameters, respond: async () => ({}) });

	await runNode(context);

	assert.deepEqual(
		context.requests.map(({ credential }) => credential),
		['taplineOAuth2Api', 'taplineApi'],
	);
});

test('workflows saved before sign-in keep using the API key', () => {
	const defaults = properties
		.filter(({ name }) => name === 'authentication')
		.map(({ default: value, displayOptions }) => [displayOptions.show['@version'][0], value]);

	assert.deepEqual(defaults, [
		[1, 'apiKey'],
		[{ _cnd: { gte: 1.1 } }, 'oAuth2'],
	]);
});
