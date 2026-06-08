export type HttpRequestOptions = {
	method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
	body?: string;
	headers?: Record<string, string>;
	signal?: AbortSignal;
	timeout?: number;
};

class HttpError extends Error {
	constructor(
		public readonly statusCode: number,
		public readonly statusText: string,
		public readonly responseText: string,
	) {
		super(`HTTP ${statusCode} ${statusText}: ${responseText}`);
		this.name = 'HttpError';
	}
}

export async function httpRequest<T = unknown>(
	url: string,
	options: HttpRequestOptions = {},
): Promise<T | undefined> {
	const { method = 'GET', body, headers, signal, timeout = 10_000 } = options;
	const requestSignal = signal
		? AbortSignal.any([signal, AbortSignal.timeout(timeout)])
		: AbortSignal.timeout(timeout);

	try {
		const response = await fetch(url, {
			body,
			headers,
			method,
			signal: requestSignal,
		});

		const text = await response.text();

		if (!response.ok) {
			throw new HttpError(response.status, response.statusText, text);
		}

		if (!text) {
			return undefined;
		}

		return JSON.parse(text) as T;
	} catch (error) {
		if (error instanceof HttpError) throw error;

		const message = error instanceof Error ? error.message : String(error);

		throw new Error(`Request failed for ${method} ${url}: ${message}`);
	}
}
