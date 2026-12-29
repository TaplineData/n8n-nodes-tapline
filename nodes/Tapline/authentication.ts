import type { INodeProperties } from 'n8n-workflow';

const authentication: INodeProperties = {
	displayName: 'Authentication',
	name: 'authentication',
	type: 'options',
	noDataExpression: true,
	options: [
		{ name: 'API Key', value: 'apiKey' },
		{ name: 'Sign in with Tapline', value: 'oAuth2' },
	],
	default: 'apiKey',
};

/** Workflows saved before sign-in existed hold no authentication value, so version 1 must default to the key. */
export const authenticationProperties: INodeProperties[] = [
	{ ...authentication, displayOptions: { show: { '@version': [1] } } },
	{
		...authentication,
		default: 'oAuth2',
		displayOptions: { show: { '@version': [{ _cnd: { gte: 1.1 } }] } },
	},
];
