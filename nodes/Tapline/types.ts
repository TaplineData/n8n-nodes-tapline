import type { IHttpRequestMethods } from 'n8n-workflow';

export interface TaplineParameter {
	in: 'query' | 'path' | 'body';
	list?: 'repeated' | 'joined';
	isDate?: boolean;
}

export type TaplinePaging =
	| { parameter: string; nextField: string }
	| { parameter: string; hasMoreField: string };

export interface TaplineEndpoint {
	method: IHttpRequestMethods;
	path: string;
	parameters: Record<string, TaplineParameter>;
	records?: string | string[];
	paging?: TaplinePaging;
	pageSize?: { parameter: string; maximum: number };
	simplifiedFields?: string[];
}
