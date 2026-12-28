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
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			required: true,
			default: '',
			description: 'Get a key at <a href="https://tapline.sh">tapline.sh</a>',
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
