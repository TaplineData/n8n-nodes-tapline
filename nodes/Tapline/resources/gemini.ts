import type { INodeProperties } from 'n8n-workflow';
import type { TaplineEndpoint } from '../types';

export const geminiProperties: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['gemini'] } },
		options: [
			{
				name: 'Get Answer with Sources',
				value: 'getAnswerWithSources',
				description:
					'Gemini answer with cited sources: ask Google Gemini a question (prompt) from one country and get its answer text, every cited source with URL, products and follow-up questions. Can take up to 120 s.',
				action: 'Get gemini answer with sources',
			},
		],
		default: 'getAnswerWithSources',
	},
	{
		displayName: 'Prompt',
		name: 'prompt',
		type: 'string',
		default: '',
		required: true,
		description: 'The question to ask, up to 1,500 characters',
		placeholder: 'e.g. What are the best CRM tools for a small startup?',
		displayOptions: { show: { resource: ['gemini'], operation: ['getAnswerWithSources'] } },
	},
	{
		displayName: 'Simplify',
		name: 'simplify',
		type: 'boolean',
		default: true,
		description: 'Whether to return a simplified version of the response instead of the raw data',
		displayOptions: { show: { resource: ['gemini'], operation: ['getAnswerWithSources'] } },
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: { resource: ['gemini'], operation: ['getAnswerWithSources'] } },
		options: [
			{
				displayName: 'Country',
				name: 'country',
				type: 'options',
				default: 'us',
				options: [
					{ name: 'Ae', value: 'ae' },
					{ name: 'Ar', value: 'ar' },
					{ name: 'At', value: 'at' },
					{ name: 'Au', value: 'au' },
					{ name: 'Be', value: 'be' },
					{ name: 'Br', value: 'br' },
					{ name: 'Ca', value: 'ca' },
					{ name: 'Ch', value: 'ch' },
					{ name: 'Cl', value: 'cl' },
					{ name: 'Co', value: 'co' },
					{ name: 'De', value: 'de' },
					{ name: 'Dk', value: 'dk' },
					{ name: 'Es', value: 'es' },
					{ name: 'Fi', value: 'fi' },
					{ name: 'Fr', value: 'fr' },
					{ name: 'Gb', value: 'gb' },
					{ name: 'ID', value: 'id' },
					{ name: 'Ie', value: 'ie' },
					{ name: 'In', value: 'in' },
					{ name: 'It', value: 'it' },
					{ name: 'Jp', value: 'jp' },
					{ name: 'Kr', value: 'kr' },
					{ name: 'Mx', value: 'mx' },
					{ name: 'My', value: 'my' },
					{ name: 'Nl', value: 'nl' },
					{ name: 'No', value: 'no' },
					{ name: 'Nz', value: 'nz' },
					{ name: 'Ph', value: 'ph' },
					{ name: 'Pl', value: 'pl' },
					{ name: 'Pt', value: 'pt' },
					{ name: 'Se', value: 'se' },
					{ name: 'Sg', value: 'sg' },
					{ name: 'Us', value: 'us' },
					{ name: 'Za', value: 'za' },
				],
				description: 'Country to ask from, any letter case, such as us',
			},
			{
				displayName: 'Retry on Refusal',
				name: 'retry_on_refusal',
				type: 'boolean',
				default: false,
				description:
					'Whether to ask once more when Gemini refuses the prompt. A refused answer is free, so a retry never costs more than one answer.',
			},
		],
	},
];

export const geminiEndpoints: Record<string, TaplineEndpoint> = {
	getAnswerWithSources: {
		method: 'GET',
		path: '/v1/gemini/answer',
		parameters: {
			prompt: { in: 'query' },
			country: { in: 'query' },
			retry_on_refusal: { in: 'query' },
		},
		simplifiedFields: ['markdown', 'cited_sources', 'search_queries', 'products', 'title'],
	},
};
