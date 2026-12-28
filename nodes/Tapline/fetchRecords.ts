import type { IDataObject } from 'n8n-workflow';
import type { TaplineRequest } from './buildRequest';
import { readPath } from './simplifyRecord';
import type { TaplineEndpoint, TaplinePaging } from './types';

type SendRequest = (request: TaplineRequest) => Promise<IDataObject>;

export async function fetchRecords(
	endpoint: TaplineEndpoint & { records: string | string[] },
	firstRequest: TaplineRequest,
	limit: number,
	sendRequest: SendRequest,
): Promise<IDataObject[]> {
	const { paging, pageSize } = endpoint;
	const records: IDataObject[] = [];
	const visitedPages = new Set<string>();
	let page: string | number | undefined;

	do {
		const pageParameters: IDataObject = {};
		if (paging && page !== undefined) pageParameters[paging.parameter] = page;
		if (pageSize) {
			pageParameters[pageSize.parameter] = Math.min(pageSize.maximum, limit - records.length);
		}
		const response = await sendRequest(addParameters(firstRequest, pageParameters));
		records.push(...findFilledList(response, [endpoint.records].flat()));

		page = paging && findNextPage(paging, response, page);
		if (page !== undefined && visitedPages.has(String(page))) break;
		visitedPages.add(String(page));
	} while (page !== undefined && records.length < limit);

	return records.slice(0, limit);
}

function findFilledList(response: IDataObject, fields: string[]): IDataObject[] {
	const lists = fields.map((field) => (response[field] as IDataObject[] | null) ?? []);
	return lists.find(({ length }) => length > 0) ?? [];
}

function addParameters(request: TaplineRequest, parameters: IDataObject): TaplineRequest {
	return request.body
		? { ...request, body: { ...request.body, ...parameters } }
		: { ...request, query: { ...request.query, ...parameters } };
}

function findNextPage(
	paging: TaplinePaging,
	response: IDataObject,
	currentPage: string | number | undefined,
): string | number | undefined {
	if ('hasMoreField' in paging) {
		return response[paging.hasMoreField] ? Number(currentPage ?? 1) + 1 : undefined;
	}
	if (response.has_more === false) return undefined;
	return (readPath(response, paging.nextField) as string | number | null) || undefined;
}
