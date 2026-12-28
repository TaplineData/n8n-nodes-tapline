import type { IDataObject, IHttpRequestMethods } from 'n8n-workflow';
import type { TaplineEndpoint, TaplineParameter } from './types';

export interface TaplineRequest {
	method: IHttpRequestMethods;
	path: string;
	query: IDataObject;
	body?: IDataObject;
}

export function buildRequest(endpoint: TaplineEndpoint, inputs: IDataObject): TaplineRequest {
	const query: IDataObject = {};
	const body: IDataObject = {};
	let path = endpoint.path;

	for (const [name, parameter] of Object.entries(endpoint.parameters)) {
		const value = formatValue(inputs[name], parameter);
		if (value === undefined) continue;
		if (parameter.in === 'path') {
			path = path.replace(`{${name}}`, encodeURIComponent(String(value)));
		} else if (parameter.in === 'body') {
			body[name] = value;
		} else {
			query[name] = value;
		}
	}
	return { method: endpoint.method, path, query, ...(endpoint.method === 'POST' && { body }) };
}

function formatValue(value: IDataObject[string], parameter: TaplineParameter) {
	if (value === undefined || value === null || value === '') return undefined;
	if (parameter.isDate) return String(value).slice(0, 10);
	if (!parameter.list) return typeof value === 'string' ? value.trim() : value;

	const entries = (Array.isArray(value) ? (value as string[]) : String(value).split(','))
		.map((entry) => String(entry).trim())
		.filter(Boolean);
	if (entries.length === 0) return undefined;
	return parameter.list === 'joined' ? entries.join(',') : entries;
}
