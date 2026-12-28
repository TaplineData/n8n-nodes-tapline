import type { INodeProperties } from 'n8n-workflow';

export const ANY_ENDPOINT = 'anyEndpoint';

const show = { resource: [ANY_ENDPOINT] };

export const anyEndpointProperties: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show },
		options: [
			{
				name: 'Send Request',
				value: 'sendRequest',
				description: 'Call any Tapline API endpoint and get its full response',
				action: 'Send custom tapline api request',
			},
		],
		default: 'sendRequest',
	},
	{
		displayName: 'Method',
		name: 'method',
		type: 'options',
		displayOptions: { show },
		options: [
			{ name: 'GET', value: 'GET' },
			{ name: 'POST', value: 'POST' },
		],
		default: 'GET',
		description: 'Most Tapline endpoints use GET',
	},
	{
		displayName: 'Path',
		name: 'path',
		type: 'string',
		required: true,
		displayOptions: { show },
		default: '',
		placeholder: 'e.g. /v1/tiktok/song',
		description:
			'The endpoint path from the <a href="https://tapline.sh/docs">Tapline API docs</a>',
	},
	{
		displayName: 'Query Parameters',
		name: 'queryParameters',
		type: 'fixedCollection',
		typeOptions: { multipleValues: true },
		placeholder: 'Add Parameter',
		displayOptions: { show: { ...show, method: ['GET'] } },
		default: {},
		options: [
			{
				displayName: 'Parameter',
				name: 'parameter',
				values: [
					{ displayName: 'Name', name: 'name', type: 'string', default: '' },
					{ displayName: 'Value', name: 'value', type: 'string', default: '' },
				],
			},
		],
	},
	{
		displayName: 'Body',
		name: 'body',
		type: 'json',
		required: true,
		displayOptions: { show: { ...show, method: ['POST'] } },
		default: '{}',
		description: 'The JSON body of the request',
	},
];
