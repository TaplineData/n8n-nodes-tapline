import type { INodeProperties } from 'n8n-workflow';
import type { TaplineEndpoint } from '../types';

export const googleNewsProperties: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['googleNews'] } },
		options: [
			{
				name: 'Get Top Headlines',
				value: 'getTopHeadlines',
				description:
					"Google News top headlines: the home page's top stories for one country edition, with title, source, publish time and URL, plus home sections and topics",
				action: 'Get google news top headlines',
			},
			{
				name: 'Search Articles',
				value: 'searchArticles',
				description:
					'Google News search: news articles for a keyword in any country and language edition, with title, snippet, source, authors, publish time and URL',
				action: 'Search google news articles',
			},
		],
		default: 'getTopHeadlines',
	},
	{
		displayName: 'Return All',
		name: 'returnAll',
		type: 'boolean',
		default: false,
		description: 'Whether to return all results or only up to a given limit',
		displayOptions: { show: { resource: ['googleNews'], operation: ['getTopHeadlines'] } },
	},
	{
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		typeOptions: { minValue: 1 },
		default: 50,
		description: 'Max number of results to return',
		displayOptions: {
			show: { resource: ['googleNews'], operation: ['getTopHeadlines'], returnAll: [false] },
		},
	},
	{
		displayName: 'Simplify',
		name: 'simplify',
		type: 'boolean',
		default: true,
		description: 'Whether to return a simplified version of the response instead of the raw data',
		displayOptions: { show: { resource: ['googleNews'], operation: ['getTopHeadlines'] } },
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: { resource: ['googleNews'], operation: ['getTopHeadlines'] } },
		options: [
			{
				displayName: 'Country',
				name: 'gl',
				type: 'string',
				default: '',
				description:
					"Two-letter country code, any case; it picks the Google News edition, in its main language unless 'Interface Language' is sent. Default us.",
				placeholder: 'e.g. us',
			},
			{
				displayName: 'Interface Language',
				name: 'hl',
				type: 'string',
				default: '',
				description:
					"Language code (en, es, pt-BR, zh-TW); when the country has no edition in it, the language's own edition is used. Default: the country's main language.",
				placeholder: 'e.g. en',
			},
		],
	},
	{
		displayName: 'Query',
		name: 'query',
		type: 'string',
		default: '',
		required: true,
		description:
			'Search text; -word, OR, site:, "exact phrase", when:, after: and before: work as on Google News',
		placeholder: 'e.g. openai',
		displayOptions: { show: { resource: ['googleNews'], operation: ['searchArticles'] } },
	},
	{
		displayName: 'Return All',
		name: 'returnAll',
		type: 'boolean',
		default: false,
		description: 'Whether to return all results or only up to a given limit',
		displayOptions: { show: { resource: ['googleNews'], operation: ['searchArticles'] } },
	},
	{
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		typeOptions: { minValue: 1 },
		default: 50,
		description: 'Max number of results to return',
		displayOptions: {
			show: { resource: ['googleNews'], operation: ['searchArticles'], returnAll: [false] },
		},
	},
	{
		displayName: 'Simplify',
		name: 'simplify',
		type: 'boolean',
		default: true,
		description: 'Whether to return a simplified version of the response instead of the raw data',
		displayOptions: { show: { resource: ['googleNews'], operation: ['searchArticles'] } },
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: { resource: ['googleNews'], operation: ['searchArticles'] } },
		options: [
			{
				displayName: 'Country',
				name: 'gl',
				type: 'string',
				default: '',
				description:
					"Two-letter country code, any case; it picks the Google News edition, in its main language unless 'Interface Language' is sent. Default us.",
				placeholder: 'e.g. us',
			},
			{
				displayName: 'Include Snippets',
				name: 'include_snippets',
				type: 'boolean',
				default: false,
				description:
					"Whether to fill snippet on the first 20 articles from each publisher page's description, within 1 second, at no extra cost",
			},
			{
				displayName: 'Interface Language',
				name: 'hl',
				type: 'string',
				default: '',
				description:
					"Language code (en, es, pt-BR, zh-TW); when the country has no edition in it, the language's own edition is used. Default: the country's main language.",
				placeholder: 'e.g. en',
			},
			{
				displayName: 'Location',
				name: 'location',
				type: 'string',
				default: '',
				description:
					"Google location string; only its country is used, to pick the edition when 'Country' is not sent",
				placeholder: 'e.g. New York, United States',
			},
			{
				displayName: 'Timeframe',
				name: 'timeframe',
				type: 'string',
				default: '',
				description:
					"How far back to search: a count and a unit, h hours, d days, w weeks, m months, y years (2h, 30d, 6m), or all (the default). A when: already in 'Query' wins.",
				placeholder: 'e.g. 7d',
			},
		],
	},
];

export const googleNewsEndpoints: Record<string, TaplineEndpoint> = {
	getTopHeadlines: {
		method: 'GET',
		path: '/v1/google-news/headlines',
		parameters: { gl: { in: 'query' }, hl: { in: 'query' } },
		records: 'articles',
		pageSize: { parameter: 'limit', maximum: 100 },
		simplifiedFields: [
			'title',
			'snippet',
			'url',
			'published_at',
			'google_updated_at',
			'source.name',
			'source.url',
			'story.title',
			'article_id',
			'google_document_id',
		],
	},
	searchArticles: {
		method: 'GET',
		path: '/v1/google-news/search',
		parameters: {
			query: { in: 'query' },
			gl: { in: 'query' },
			hl: { in: 'query' },
			location: { in: 'query' },
			timeframe: { in: 'query' },
			include_snippets: { in: 'query' },
		},
		records: 'articles',
		pageSize: { parameter: 'limit', maximum: 100 },
		simplifiedFields: [
			'title',
			'snippet',
			'url',
			'published_at',
			'google_updated_at',
			'source.name',
			'source.url',
			'story.title',
			'article_id',
			'google_document_id',
		],
	},
};
