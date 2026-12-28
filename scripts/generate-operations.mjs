import { mkdir, readFile, writeFile } from 'node:fs/promises';
import prettier from 'prettier';
import prettierOptions from '../.prettierrc.js';

const SPEC_URL = 'https://api.tapline.sh/openapi.json';
const ROOT = new URL('..', import.meta.url);
const OUTPUT_DIRECTORY = new URL('nodes/Tapline/resources/', ROOT);
const CODEX_FILE = new URL('nodes/Tapline/Tapline.node.json', ROOT);
const CURSOR_PARAMETERS = ['cursor', 'max_cursor', 'min_time', 'next_max_id', 'max_id'];
const PAGE_SIZE_PARAMETERS = ['limit', 'page_size'];
const NO_EFFECT_DESCRIPTION = /^(Ignored|Retained for compatibility|Accepted for compatibility)/;
const SIMPLIFIED_FIELD_COUNT = 10;
const UPPERCASE_WORDS = ['id', 'url', 'ai', 'tv', 'hd', 'hoa', 'mls', 'uri', 'cid'];
const PLAIN_LABELS = {
	gl: 'Country',
	hl: 'Interface Language',
	tz: 'Time Zone',
	lat: 'Latitude',
	lon: 'Longitude',
	ne_lat: 'Northeast Latitude',
	ne_long: 'Northeast Longitude',
	sw_lat: 'Southwest Latitude',
	sw_long: 'Southwest Longitude',
	sec_uid: 'Secondary User ID',
	zpid: 'Zillow Property ID',
	radius_km: 'Radius (Km)',
};
const LOWERCASE_WORDS = [
	'a',
	'an',
	'and',
	'by',
	'for',
	'in',
	'of',
	'on',
	'or',
	'over',
	'the',
	'to',
	'with',
];
const USEFUL_FIELD_PATTERNS = [
	/(^|\.)(title|name|nickname|full_?name|display_?name|headline)$/i,
	/(^|\.)(text|transcript|markdown|caption|desc|body|snippet)$/i,
	/(^|\.)(url|link|share_url|publicIdentifier|handle|username|unique_id)$/i,
	/(^|\.)(id|key|code|zpid|video_id|room_id|place_id|feature_id|app_id|aweme_id|channel_id)$/i,
	/(price|amount|salary|rating|zestimate)/i,
	/(follower|like|view|play|comment|reply|share|review|digg|total)_?count$/i,
	/(address|location|company|phone|website|email|language)(\.name)?$/i,
	/(published|posted|created|create_time|date|timestamp)/i,
	/(description|biography|bio|about|signature)$/i,
];

const spec = await loadSpec(process.argv[2]);
const selection = JSON.parse(await readFile(new URL('scripts/operations.json', ROOT), 'utf8'));

await mkdir(OUTPUT_DIRECTORY, { recursive: true });
const resources = Object.entries(selection)
	.map(([name, { operations }]) => ({ name, value: toCamelCase(name), operations }))
	.sort((a, b) => a.name.localeCompare(b.name));
for (const resource of resources) {
	await writeTypeScript(`${resource.value}.ts`, renderResource(resource));
}
await writeTypeScript('index.ts', renderIndex(resources));
await writeCodexAliases();

async function loadSpec(filePath) {
	if (filePath) return JSON.parse(await readFile(filePath, 'utf8'));
	const response = await fetch(SPEC_URL);
	if (!response.ok) throw new Error(`${SPEC_URL} answered ${response.status}`);
	return await response.json();
}

async function writeTypeScript(fileName, source) {
	const formatted = await prettier.format(source, { ...prettierOptions, parser: 'typescript' });
	await writeFile(new URL(fileName, OUTPUT_DIRECTORY), formatted);
}

async function writeCodexAliases() {
	const codex = JSON.parse(await readFile(CODEX_FILE, 'utf8'));
	codex.alias = [...new Set(Object.values(selection).flatMap(({ aliases }) => aliases))];
	await writeFile(CODEX_FILE, `${JSON.stringify(codex, null, '\t')}\n`);
}

function renderResource(resource) {
	const operations = resource.operations
		.map((selected) => buildOperation(resource, selected))
		.sort((a, b) => a.option.name.localeCompare(b.option.name));
	const operationProperty = {
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: [resource.value] } },
		options: operations.map(({ option }) => option),
		default: operations[0].option.value,
	};
	const properties = [
		operationProperty,
		...operations.flatMap((operation) => operation.properties),
	];
	const endpoints = Object.fromEntries(
		operations.map(({ option, endpoint }) => [option.value, endpoint]),
	);
	return `import type { INodeProperties } from 'n8n-workflow';
import type { TaplineEndpoint } from '../types';

export const ${resource.value}Properties: INodeProperties[] = ${JSON.stringify(properties)};

export const ${resource.value}Endpoints: Record<string, TaplineEndpoint> = ${JSON.stringify(endpoints)};
`;
}

function renderIndex(allResources) {
	const imports = allResources.map(
		({ value }) => `import { ${value}Endpoints, ${value}Properties } from './${value}';`,
	);
	const options = [...allResources, { name: 'Any Endpoint', value: 'anyEndpoint' }]
		.map(({ name, value }) => ({ name, value }))
		.sort((a, b) => a.name.localeCompare(b.name));
	return `import type { INodeProperties, INodePropertyOptions } from 'n8n-workflow';
import type { TaplineEndpoint } from '../types';
${imports.join('\n')}

export const resourceOptions: INodePropertyOptions[] = ${JSON.stringify(options)};

export const resourceProperties: INodeProperties[] = [${allResources
		.map(({ value }) => `...${value}Properties`)
		.join(', ')}];

export const endpoints: Record<string, Record<string, TaplineEndpoint>> = {${allResources
		.map(({ value }) => `${value}: ${value}Endpoints`)
		.join(', ')}};
`;
}

function buildOperation(resource, { path, name, records, maxPageSize, visible = [], simplified }) {
	const methods = spec.paths[path];
	if (!methods) throw new Error(`${path} is not in the API spec`);
	const [method, route] = Object.entries(methods)[0];
	const response = resolveSchema(route.responses['200'].content['application/json'].schema);
	const parameters = listParameters(route).filter(
		({ description }) => !NO_EFFECT_DESCRIPTION.test(description),
	);
	const value = toCamelCase(name);
	const paging = findPaging(parameters, response);
	const pageSize = records && parameters.find((p) => PAGE_SIZE_PARAMETERS.includes(p.name));
	const inputs = parameters.filter(
		(parameter) => parameter.name !== paging?.parameter && parameter !== pageSize,
	);
	const recordSchemas = [records ?? []].flat().map((field) => {
		const schema = resolveSchema(response.properties?.[field]);
		if (!schema?.items) throw new Error(`${path} has no "${field}" list`);
		return schema;
	});
	const outputSchema = records ? resolveSchema(recordSchemas[0].items) : response;
	const unknownField = (simplified || []).find((field) => !hasPath(outputSchema, field));
	if (unknownField) throw new Error(`${path} has no "${unknownField}" field`);
	const simplifiedFields = simplified ?? pickSimplifiedFields(outputSchema);
	const show = { resource: [resource.value], operation: [value] };
	const isVisible = (input) =>
		input.required || input.isAlternative || visible.includes(input.name);
	const optionalInputs = inputs.filter((input) => !isVisible(input));

	const properties = inputs
		.filter(isVisible)
		.map((input) => ({ ...buildField(input, inputs), displayOptions: { show } }));
	if (paging || pageSize) properties.push(...buildLimitFields(show));
	if (simplifiedFields) properties.push(buildSimplifyField(show));
	if (optionalInputs.length > 0) {
		properties.push({
			displayName: 'Additional Fields',
			name: 'additionalFields',
			type: 'collection',
			placeholder: 'Add Field',
			default: {},
			displayOptions: { show },
			options: optionalInputs
				.map((input) => buildField(input, inputs))
				.sort((a, b) => a.displayName.localeCompare(b.displayName)),
		});
	}
	if (properties.length === 0 && inputs.length > 0) throw new Error(`${path} shows no inputs`);

	return {
		option: {
			name,
			value,
			description: cleanDescription(route.description.split('\n\n')[0], inputs),
			action: buildAction(resource.name, name),
		},
		properties,
		endpoint: {
			method: method.toUpperCase(),
			path,
			parameters: Object.fromEntries(inputs.map((input) => [input.name, describeTransport(input)])),
			...(records && { records }),
			...(paging && { paging }),
			...(pageSize && {
				pageSize: { parameter: pageSize.name, maximum: maxPageSize ?? pageSize.schema.maximum },
			}),
			...(simplifiedFields && { simplifiedFields }),
		},
	};
}

function listParameters(route) {
	const queryAndPath = (route.parameters ?? []).map((parameter) => ({
		name: parameter.name,
		location: parameter.in,
		required: parameter.required,
		explode: parameter.explode ?? true,
		rawSchema: parameter.schema,
		description: parameter.description ?? '',
	}));
	const bodySchema = route.requestBody?.content['application/json'].schema;
	const body = Object.entries(bodySchema ? resolveSchema(bodySchema).properties : {}).map(
		([name, rawSchema]) => ({
			name,
			location: 'body',
			required: (resolveSchema(bodySchema).required ?? []).includes(name),
			explode: true,
			rawSchema,
			description: rawSchema.description ?? '',
		}),
	);
	return [...queryAndPath, ...body].map(({ rawSchema, ...parameter }) => ({
		...parameter,
		isAlternative: 'x-tapline-at-least-one' in rawSchema,
		example: rawSchema.examples?.[0],
		defaultValue: rawSchema.default,
		schema: resolveSchema(rawSchema),
		isDate: isDate(rawSchema),
	}));
}

function resolveSchema(schema) {
	if (schema?.$ref) {
		return resolveSchema(spec.components.schemas[schema.$ref.split('/').at(-1)]);
	}
	const alternatives = schema?.anyOf?.filter(({ type }) => type !== 'null');
	if (alternatives?.length === 1) return resolveSchema(alternatives[0]);
	return schema;
}

function findType(schema) {
	return [schema.type].flat().find((type) => type !== 'null');
}

function findPaging(parameters, response) {
	const fields = response.properties ?? {};
	const cursor = parameters.find(({ name }) => CURSOR_PARAMETERS.includes(name));
	if (cursor && resolveSchema(fields.pagination)?.properties?.next_cursor) {
		return { parameter: cursor.name, nextField: 'pagination.next_cursor' };
	}
	if (cursor && fields[cursor.name]) return { parameter: cursor.name, nextField: cursor.name };
	const page = parameters.find(({ name }) => name === 'page');
	if (page && fields.hasNextPage) return { parameter: 'page', hasMoreField: 'hasNextPage' };
	return undefined;
}

function describeTransport({ location, schema, explode, isDate }) {
	return {
		in: location,
		...(findType(schema) === 'array' && { list: explode ? 'repeated' : 'joined' }),
		...(isDate && { isDate }),
	};
}

function isDate(rawSchema) {
	const schema = resolveSchema(rawSchema);
	const isDescribedAsDate = /\(YYYY-MM-DD\)/.test(rawSchema.description ?? '');
	return findType(schema) === 'string' && (schema.format === 'date' || isDescribedAsDate);
}

function buildField(input, inputs) {
	const { schema, defaultValue, example } = input;
	const displayName = toDisplayName(input.name);
	const field = {
		displayName,
		name: input.name,
		...buildFieldType(input),
		...(input.required && { required: true }),
	};
	const type = findType(schema);
	const isTextList = type === 'array' && field.type === 'string';
	const description = cleanDescription(
		isTextList && !/comma/i.test(input.description)
			? `${input.description.replace(/\.$/, '')}. Separate several with commas.`
			: input.description,
		inputs,
	);
	if (type === 'boolean') {
		field.description = `Whether to ${toBooleanPhrase(description, displayName)}`;
	} else if (description && description.toLowerCase() !== displayName.toLowerCase()) {
		field.description = description;
	}
	if (field.type === 'string' && example !== undefined && defaultValue === undefined) {
		field.placeholder = `e.g. ${example}`;
	}
	return field;
}

function buildFieldType({ schema, defaultValue, isDate }) {
	const type = findType(schema);
	if (type === 'boolean') return { type: 'boolean', default: defaultValue ?? false };
	if (type === 'integer' || type === 'number') {
		const typeOptions = {
			...(schema.minimum !== undefined && { minValue: schema.minimum }),
			...(schema.maximum !== undefined && { maxValue: schema.maximum }),
			...(type === 'number' && { numberPrecision: 6 }),
		};
		return {
			type: 'number',
			default: defaultValue ?? '',
			...(Object.keys(typeOptions).length > 0 && { typeOptions }),
		};
	}
	if (type === 'array') {
		const values = resolveSchema(schema.items).enum;
		return values
			? { type: 'multiOptions', default: [], options: buildOptions(values) }
			: { type: 'string', default: '' };
	}
	if (schema.enum) {
		const options = buildOptions(schema.enum);
		return { type: 'options', default: defaultValue ?? options[0].value, options };
	}
	if (isDate) return { type: 'dateTime', default: '' };
	return { type: 'string', default: defaultValue ?? '' };
}

function buildOptions(values) {
	return values
		.map((value) => ({ name: toDisplayName(String(value)), value }))
		.sort((a, b) => a.name.localeCompare(b.name));
}

function buildLimitFields(show) {
	return [
		{
			displayName: 'Return All',
			name: 'returnAll',
			type: 'boolean',
			default: false,
			description: 'Whether to return all results or only up to a given limit',
			displayOptions: { show },
		},
		{
			displayName: 'Limit',
			name: 'limit',
			type: 'number',
			typeOptions: { minValue: 1 },
			default: 50,
			description: 'Max number of results to return',
			displayOptions: { show: { ...show, returnAll: [false] } },
		},
	];
}

function buildSimplifyField(show) {
	return {
		displayName: 'Simplify',
		name: 'simplify',
		type: 'boolean',
		default: true,
		description: 'Whether to return a simplified version of the response instead of the raw data',
		displayOptions: { show },
	};
}

function pickSimplifiedFields(schema) {
	const paths = listScalarPaths(schema);
	const fieldCount = Object.keys(schema.properties ?? {}).length;
	if (fieldCount <= SIMPLIFIED_FIELD_COUNT && paths.length <= SIMPLIFIED_FIELD_COUNT) {
		return undefined;
	}
	const pickedPerPattern = new Map();
	return paths
		.map((path) => ({ path, depth: path.split('.').length }))
		.sort((a, b) => a.depth - b.depth)
		.map(({ path, depth }) => {
			const pattern = USEFUL_FIELD_PATTERNS.findIndex((candidate) => candidate.test(path));
			const rank = pattern === -1 ? USEFUL_FIELD_PATTERNS.length : pattern;
			const alreadyPicked = pickedPerPattern.get(rank) ?? 0;
			pickedPerPattern.set(rank, alreadyPicked + 1);
			return { path, rank, round: alreadyPicked + depth + (pattern === -1 ? 3 : 0) };
		})
		.sort((a, b) => a.round - b.round || a.rank - b.rank)
		.slice(0, SIMPLIFIED_FIELD_COUNT)
		.map(({ path }) => path);
}

function listScalarPaths(schema, prefix = '', depth = 0) {
	return Object.entries(schema.properties ?? {}).flatMap(([name, rawField]) => {
		const field = resolveSchema(rawField);
		if (field.properties) {
			return depth < 1 ? listScalarPaths(field, `${prefix}${name}.`, depth + 1) : [];
		}
		return ['array', 'object', undefined].includes(findType(field)) ? [] : [`${prefix}${name}`];
	});
}

function hasPath(schema, path) {
	const [name, ...rest] = path.split('.');
	const field = resolveSchema(schema.properties?.[name]);
	return Boolean(field) && (rest.length === 0 || hasPath(field, rest.join('.')));
}

function cleanDescription(text, inputs) {
	const withFieldNames = text.replace(/`([^`]*)`/g, (_, code) => {
		const isInput = inputs.some(({ name }) => name === code);
		return isInput ? `'${toDisplayName(code)}'` : code;
	});
	const cleaned = withFieldNames
		.replace(/\s+/g, ' ')
		.replace(/ For [^.]*? use [^.]*\./g, '')
		.replace(/ Repeat [^.]*\./g, '')
		.replace(/[;,]? \(?repeat(able|( the parameter)? (for|or))[^.)]*\)?/g, '')
		.replace(/\bids\b/gi, 'IDs')
		.replace(/\bid\b/gi, 'ID')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.trim();
	const isOneSentence = !cleaned.replace('e.g.', '').includes('. ');
	const punctuated = isOneSentence
		? cleaned.replace(/\.$/, '')
		: cleaned.replace(/([^.!?])$/, '$1.');
	return punctuated.charAt(0).toUpperCase() + punctuated.slice(1);
}

function toBooleanPhrase(description, displayName) {
	if (!description) return `use ${displayName.toLowerCase()}`;
	const phrase = description.replace(/^Set to true to /, '').replace(/^Whether (to )?/, '');
	const verb =
		/^(only|filter|include|return|ask|read|add|fill|leave|exclude|hide|keep|show|skip)\b/i;
	if (!verb.test(phrase)) return `use '${displayName}'. ${phrase}`;
	const lowered = phrase.charAt(0).toLowerCase() + phrase.slice(1);
	return lowered.startsWith('only ') ? `return ${lowered}` : lowered;
}

function buildAction(resourceName, operationName) {
	const platform = resourceName.match(/\((.+)\)/)?.[1] ?? resourceName;
	const [verb, ...object] = operationName.split(' ');
	const lowercased = `${platform} ${object.join(' ')}`
		.split(' ')
		.map((word) => (word === word.toUpperCase() ? word : word.toLowerCase()));
	return [verb, ...lowercased].join(' ');
}

function toDisplayName(name) {
	if (PLAIN_LABELS[name]) return PLAIN_LABELS[name];
	return name
		.split(/[_\s-]+/)
		.filter(Boolean)
		.map((word, position) => {
			const lower = word.toLowerCase();
			if (UPPERCASE_WORDS.includes(lower)) return lower.toUpperCase();
			if (lower === 'ids') return 'IDs';
			if (position > 0 && LOWERCASE_WORDS.includes(lower)) return lower;
			return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
		})
		.join(' ');
}

function toCamelCase(name) {
	const words = name.match(/[A-Za-z0-9]+/g);
	return words
		.map((word, position) =>
			position === 0
				? word.toLowerCase()
				: word.charAt(0).toUpperCase() + word.slice(1).toLowerCase(),
		)
		.join('');
}
