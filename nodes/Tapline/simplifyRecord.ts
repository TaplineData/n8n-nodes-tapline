import type { IDataObject } from 'n8n-workflow';

export function readPath(record: IDataObject, path: string): IDataObject[string] {
	return path
		.split('.')
		.reduce<IDataObject[string]>((value, key) => (value as IDataObject | undefined)?.[key], record);
}

export function simplifyRecord(record: IDataObject, fields: string[]): IDataObject {
	return Object.fromEntries(
		fields.map((field) => [field.replace(/\./g, '_'), readPath(record, field) ?? null]),
	);
}
