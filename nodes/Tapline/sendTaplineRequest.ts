import {
	NodeApiError,
	NodeOperationError,
	type IDataObject,
	type IExecuteFunctions,
	type IHttpRequestOptions,
	type JsonObject,
} from 'n8n-workflow';
import type { TaplineRequest } from './buildRequest';

const API_BASE_URL = 'https://api.tapline.sh';
const API_PATH = /^\/v\d+\/[^?#\\]+$/;

const NEXT_STEPS: Record<string, string> = {
	'401':
		'Sign in again in the Tapline credential, or check its API key. Keys are at https://tapline.sh',
	'402':
		'Your Tapline account has no credits left for this request. Add credits at https://tapline.sh',
	'404': 'Check that the ID, handle or URL is right and that the page is public',
	'429':
		'Too many requests at once. Turn on Retry On Fail in the node settings, or send fewer items at a time',
	'503':
		'The source site did not answer in time. Turn on Retry On Fail in the node settings, or run the node again',
};

interface TaplineErrorBody {
	message?: string;
	details?: Array<{ loc?: Array<string | number>; msg?: string }>;
}

export async function sendTaplineRequest(
	this: IExecuteFunctions,
	itemIndex: number,
	{ method, path, query, body }: TaplineRequest,
): Promise<IDataObject> {
	if (!API_PATH.test(path) || path.split('/').some((segment) => /^\.+$/.test(segment))) {
		throw new NodeOperationError(this.getNode(), `'${path}' is not a Tapline API path`, {
			itemIndex,
			description: "Use a path from https://tapline.sh/docs, for example '/v1/tiktok/profile'",
		});
	}
	const usesSignIn = this.getNodeParameter('authentication', itemIndex) === 'oAuth2';
	const credentialType = usesSignIn ? 'taplineOAuth2Api' : 'taplineApi';
	const options: IHttpRequestOptions = {
		method,
		baseURL: API_BASE_URL,
		url: path,
		qs: query,
		arrayFormat: 'repeat',
		headers: { 'X-Tapline-Client': 'n8n' },
		json: true,
		...(body && { body }),
	};
	try {
		return await this.helpers.httpRequestWithAuthentication.call(this, credentialType, options);
	} catch (error) {
		throw buildApiError.call(this, error, itemIndex);
	}
}

function buildApiError(this: IExecuteFunctions, error: JsonObject, itemIndex: number) {
	const apiError = new NodeApiError(this.getNode(), error, { itemIndex });
	const { message, details } = (apiError.context.data ?? {}) as TaplineErrorBody;
	const reasons = (details ?? [])
		.map(({ loc, msg }) =>
			[loc?.slice(1).join('.'), msg?.replace(/\.$/, '')].filter(Boolean).join(': '),
		)
		.join('. ');
	apiError.context.itemIndex = itemIndex;
	apiError.message = message ?? apiError.message;
	apiError.description = reasons || NEXT_STEPS[apiError.httpCode ?? ''] || apiError.description;
	return apiError;
}
