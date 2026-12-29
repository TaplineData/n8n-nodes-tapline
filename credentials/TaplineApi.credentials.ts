import type {
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class TaplineApi implements ICredentialType {
	name = 'taplineApi';

	displayName = 'Tapline API';

	icon = {
		light: 'file:../nodes/Tapline/tapline.svg',
		dark: 'file:../nodes/Tapline/tapline.dark.svg',
	} as const;

	documentationUrl = 'https://github.com/TaplineData/n8n-nodes-tapline#credentials';

	properties: INodeProperties[] = [
		{
			displayName:
				'No key yet? <a href="https://tapline.sh/sign-up?utm_source=n8n&utm_medium=node" target="_blank">Sign up free ↗</a> (100 credits, no card), then <a href="https://tapline.sh/dashboard?tab=api-keys" target="_blank">copy your key here ↗</a>.',
			name: 'signUpNotice',
			type: 'notice',
			default: '',
		},
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			required: true,
			default: '',
			description: 'One key works for every site in this node',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				'X-API-Key': '={{$credentials.apiKey}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://api.tapline.sh',
			url: '/v1/account/credits',
		},
	};
}
