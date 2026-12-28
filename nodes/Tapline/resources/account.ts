import type { INodeProperties } from 'n8n-workflow';
import type { TaplineEndpoint } from '../types';

export const accountProperties: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['account'] } },
		options: [
			{
				name: 'Get Credit Balance',
				value: 'getCreditBalance',
				description:
					'Tapline account credit balance: total credits remaining, plan credits remaining and included, prepaid credits and the subscription renewal date. This check is free and has no rate limit.',
				action: 'Get account credit balance',
			},
		],
		default: 'getCreditBalance',
	},
];

export const accountEndpoints: Record<string, TaplineEndpoint> = {
	getCreditBalance: { method: 'GET', path: '/v1/account/credits', parameters: {} },
};
