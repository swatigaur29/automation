import { parseAddressList } from 'email-addresses';

export type HeaderArrayItem = { name: string; value?: string };
export type HeaderInput =
	| Record<string, string | string[] | undefined>
	| HeaderArrayItem[]
	| undefined;

export function toHeaderMap(
	headers: HeaderInput,
): Record<string, string | string[]> {
	const normalized: Record<string, string | string[]> = {};

	if (!headers) return normalized;

	if (Array.isArray(headers)) {
		for (const headerItem of headers) {
			if (!headerItem?.name) continue;

			normalized[headerItem.name.toLowerCase()] = headerItem.value ?? '';
		}

		return normalized;
	}

	for (const [rawKey, rawValue] of Object.entries(headers)) {
		const key = rawKey.toLowerCase();

		if (Array.isArray(rawValue)) {
			normalized[key] = rawValue.map((item) => String(item));
		} else if (typeof rawValue === 'string') {
			normalized[key] = rawValue;
		} else {
			normalized[key] = '';
		}
	}
	return normalized;
}

export function extractSubject(
	headerMap: Record<string, string | string[]>,
	fallback?: string,
): string {
	const subjectValue = headerMap.subject;

	if (Array.isArray(subjectValue)) {
		return String(subjectValue[0] ?? fallback ?? '');
	}

	return String(subjectValue ?? fallback ?? '');
}

export function extractRecipients(
	headerMap: Record<string, string | string[]>,
	fallback?: string | string[],
): string[] {
	const toValue = headerMap.to ?? fallback;

	if (!toValue) return [];

	const raw = Array.isArray(toValue) ? toValue.join(', ') : toValue;
	const parsed = parseAddressList(raw);

	if (!parsed) return [];

	return parsed
		.map((address) => ('address' in address ? address.address : null))
		.filter((email): email is string => !!email)
		.map((email) => email.toLowerCase());
}
