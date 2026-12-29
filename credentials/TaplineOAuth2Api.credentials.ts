import type { ICredentialType, INodeProperties } from 'n8n-workflow';

export class TaplineOAuth2Api implements ICredentialType {
	name = 'taplineOAuth2Api';

	extends = ['oAuth2Api'];

	displayName = 'Tapline OAuth2 API';

	icon = {
		light: 'file:../nodes/Tapline/tapline.svg',
		dark: 'file:../nodes/Tapline/tapline.dark.svg',
	} as const;

	documentationUrl = 'https://github.com/TaplineData/n8n-nodes-tapline#credentials';

	dynamicClientRegistration = true;

	properties: INodeProperties[] = [
		{
			displayName: 'Use Dynamic Client Registration',
			name: 'useDynamicClientRegistration',
			type: 'hidden',
			default: true,
		},
		{
			displayName: 'Server URL',
			name: 'serverUrl',
			type: 'hidden',
			default: 'https://api.tapline.sh/mcp',
		},
		{
			displayName: 'Scope',
			name: 'scope',
			type: 'hidden',
			default: 'openid profile email offline_access',
		},
	];
}
