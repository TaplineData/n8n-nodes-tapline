import {
	NodeApiError,
	NodeConnectionTypes,
	NodeOperationError,
	type IDataObject,
	type IExecuteFunctions,
	type IHttpRequestMethods,
	type INodeExecutionData,
	type INodeType,
	type INodeTypeDescription,
	type JsonObject,
} from 'n8n-workflow';
import { buildRequest, type TaplineRequest } from './buildRequest';
import { ANY_ENDPOINT, anyEndpointProperties } from './anyEndpoint';
import { authenticationProperties } from './authentication';
import { fetchRecords } from './fetchRecords';
import { endpoints, resourceOptions, resourceProperties } from './resources';
import { sendTaplineRequest } from './sendTaplineRequest';
import { simplifyRecord } from './simplifyRecord';

export class Tapline implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Tapline',
		name: 'tapline',
		icon: { light: 'file:tapline.svg', dark: 'file:tapline.dark.svg' },
		group: ['input'],
		version: [1, 1.1],
		defaultVersion: 1.1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description:
			'Get public web data with one API key: Instagram, LinkedIn, TikTok and YouTube profiles and posts, Google Maps places, web search, news, jobs, homes, travel, ads and AI answers',
		defaults: {
			name: 'Tapline',
		},
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'taplineOAuth2Api',
				required: true,
				displayOptions: { show: { authentication: ['oAuth2'] } },
			},
			{
				name: 'taplineApi',
				required: true,
				displayOptions: { show: { authentication: ['apiKey'] } },
			},
		],
		properties: [
			...authenticationProperties,
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: resourceOptions,
				default: 'instagram',
			},
			...anyEndpointProperties,
			...resourceProperties,
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const returnData: INodeExecutionData[] = [];
		for (let i = 0; i < this.getInputData().length; i++) {
			try {
				const records = await runOperation.call(this, i);
				returnData.push(...records.map((json) => ({ json, pairedItem: { item: i } })));
			} catch (error) {
				if (!this.continueOnFail()) {
					throw error instanceof NodeOperationError
						? error
						: new NodeApiError(this.getNode(), error as JsonObject, { itemIndex: i });
				}
				returnData.push({ json: { error: error.message }, pairedItem: { item: i } });
			}
		}
		return [returnData];
	}
}

async function runOperation(this: IExecuteFunctions, itemIndex: number): Promise<IDataObject[]> {
	const sendRequest = async (request: TaplineRequest) =>
		await sendTaplineRequest.call(this, itemIndex, request);
	const resource = this.getNodeParameter('resource', itemIndex) as string;
	if (resource === ANY_ENDPOINT) {
		return [await sendRequest(readCustomRequest.call(this, itemIndex))];
	}

	const operation = this.getNodeParameter('operation', itemIndex) as string;
	const endpoint = endpoints[resource][operation];
	const additionalFields = this.getNodeParameter('additionalFields', itemIndex, {}) as IDataObject;
	const visibleFields = Object.fromEntries(
		Object.keys(endpoint.parameters).map((name) => [
			name,
			this.getNodeParameter(name, itemIndex, null) as IDataObject[string],
		]),
	);
	const request = buildRequest(endpoint, { ...visibleFields, ...additionalFields });

	const { records: recordsField, simplifiedFields } = endpoint;
	const returnAll = this.getNodeParameter('returnAll', itemIndex, false) as boolean;
	const limit = returnAll
		? Number.POSITIVE_INFINITY
		: (this.getNodeParameter('limit', itemIndex, Number.POSITIVE_INFINITY) as number);
	const records = recordsField
		? await fetchRecords({ ...endpoint, records: recordsField }, request, limit, sendRequest)
		: [await sendRequest(request)];

	const isSimplified = this.getNodeParameter('simplify', itemIndex, false) as boolean;
	return simplifiedFields && isSimplified
		? records.map((record) => simplifyRecord(record, simplifiedFields))
		: records;
}

function readCustomRequest(this: IExecuteFunctions, itemIndex: number): TaplineRequest {
	const method = this.getNodeParameter('method', itemIndex) as IHttpRequestMethods;
	const path = (this.getNodeParameter('path', itemIndex) as string).trim();
	if (method === 'GET') {
		const parameters = this.getNodeParameter('queryParameters.parameter', itemIndex, []) as Array<{
			name: string;
			value: string;
		}>;
		const query = Object.fromEntries(parameters.map(({ name, value }) => [name, value]));
		return { method, path, query };
	}
	const body = this.getNodeParameter('body', itemIndex) as string | IDataObject;
	if (typeof body !== 'string') return { method, path, query: {}, body };
	try {
		return { method, path, query: {}, body: JSON.parse(body) as IDataObject };
	} catch {
		throw new NodeOperationError(this.getNode(), "The 'Body' field is not valid JSON", {
			itemIndex,
		});
	}
}
