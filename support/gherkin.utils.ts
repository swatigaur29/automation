import type { DataTable } from '@cucumber/cucumber';

export function parseDocStringToArray(docString: string): string[] {
	return docString.split(/\r?\n/).flatMap((line) => {
		const trimmed = line.trim();
		return trimmed.length > 0 ? [trimmed] : [];
	});
}

export function parseDataTableAsKeyValuePairs(
	dataTable: DataTable,
): [string, string][] {
	const rowsHash = dataTable.rowsHash();
	return Object.entries(rowsHash);
}

export function parseDocStringToEntries(docString: string): [string, string][] {
	const entries: Array<[string, string]> = [];

	for (const line of docString.split('\n')) {
		const trimmed = line.trim();

		if (!trimmed) continue;
		if (!trimmed.includes(':')) continue;

		const colonIndex = trimmed.indexOf(':');
		const key = trimmed.slice(0, colonIndex).trim();
		const value = trimmed.slice(colonIndex + 1).trim();

		if (!key) continue;

		entries.push([key, value]);
	}

	return entries;
}
