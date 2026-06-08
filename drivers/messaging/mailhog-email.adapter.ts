import { MAILHOG } from '#support/config/inbox.config';
import { isRecord } from '#utils/object.utils';
import { httpRequest } from '../common/http-client';
import type { EmailAdapter, NormalizedMessage } from './message.adapter';
import {
	extractRecipients,
	extractSubject,
	toHeaderMap,
} from './utils/email-parse';

type AnyHeaders = Record<string, string[] | string | undefined>;

type AnyMessage = {
	Content?: {
		Body?: string;
		Headers?: AnyHeaders;
	};
	headers?: AnyHeaders;
	Headers?: AnyHeaders;
	HTML?: string;
	Id?: string;
	ID?: string;
	MIME?: {
		Parts?: Array<{
			Body?: string;
			Headers?: AnyHeaders;
		}>;
	};
	Subject?: string;
	Text?: string;
	To?: string | string[];
};

function idFrom(message: AnyMessage): string | undefined {
	if (typeof message.ID === 'string') return message.ID;
	if (typeof message.Id === 'string') return message.Id;

	return undefined;
}

function htmlFrom(message: AnyMessage): string | undefined {
	const parts = message.MIME?.Parts ?? [];

	for (const part of parts) {
		const contentTypeHeader = part.Headers?.['Content-Type'];

		const contentType = Array.isArray(contentTypeHeader)
			? contentTypeHeader[0]
			: contentTypeHeader;

		if (typeof contentType !== 'string') continue;
		if (!contentType.toLowerCase().includes('text/html')) continue;

		return part.Body;
	}

	return message.HTML ?? message.Content?.Body;
}

function normalizeMessage(message: AnyMessage): NormalizedMessage {
	const rawHeaders: AnyHeaders =
		message.Content?.Headers || message.Headers || message.headers || {};

	const headerMap = toHeaderMap(rawHeaders);
	const id = idFrom(message);
	const subject = extractSubject(headerMap, message.Subject);
	const to = extractRecipients(headerMap, message.To ?? []);
	const html = htmlFrom(message);
	const text = message.Text ?? '';

	return { html, id, raw: message, subject: String(subject || ''), text, to };
}

function isAnyMessageArray(value: unknown): value is AnyMessage[] {
	return Array.isArray(value);
}

async function fetchProviderMessages(): Promise<AnyMessage[]> {
	let lastError: unknown;

	try {
		const responseV2 = await httpRequest(`${MAILHOG.baseUrl}/api/v2/messages`, {
			method: 'GET',
		});

		if (!isRecord(responseV2))
			throw new Error('Unexpected response shape from /api/v2/messages');

		const items = 'items' in responseV2 ? responseV2.items : undefined;

		if (isAnyMessageArray(items)) return items;
	} catch (error) {
		lastError = error;
	}

	try {
		const responseV1 = await httpRequest(`${MAILHOG.baseUrl}/api/v1/messages`, {
			method: 'GET',
		});

		if (isAnyMessageArray(responseV1)) return responseV1;

		if (!isRecord(responseV1)) {
			throw new Error('Unexpected response shape from /api/v1/messages');
		}

		const items = 'items' in responseV1 ? responseV1.items : undefined;

		if (isAnyMessageArray(items)) return items;

		const messages = 'messages' in responseV1 ? responseV1.messages : undefined;

		if (isAnyMessageArray(messages)) return messages;
	} catch (error) {
		lastError = error;
	}

	throw new Error(`Failed to fetch MailHog messages: ${String(lastError)}`);
}

/** Return the Date header value from a raw MailHog message, if present. */
function getDateHeader(message: AnyMessage): string | undefined {
	const rawHeaders: AnyHeaders =
		message.Content?.Headers || message.Headers || message.headers || {};
	const value = rawHeaders.Date;
	return Array.isArray(value) ? value[0] : value;
}

/** Return true when the message should be excluded based on the onlyAfterMs cutoff. */
function isTooOld(message: AnyMessage, onlyAfterMs: number): boolean {
	const dateHeader = getDateHeader(message);
	if (typeof dateHeader !== 'string') return false;
	const msgTime = new Date(dateHeader).getTime();
	return !Number.isNaN(msgTime) && msgTime < onlyAfterMs;
}

export class MailhogEmailAdapter implements EmailAdapter {
	async purgeInbox(): Promise<void> {
		await httpRequest(`${MAILHOG.baseUrl}/api/v1/messages`, {
			method: 'DELETE',
		});
	}

	async fetchMessages(
		predicate?: (msg: NormalizedMessage) => boolean,
		opts?: { onlyAfterMs?: number },
	): Promise<NormalizedMessage[]> {
		const raw = await fetchProviderMessages();
		const normalizedMessages: NormalizedMessage[] = [];

		for (const message of raw) {
			if (opts?.onlyAfterMs && isTooOld(message, opts.onlyAfterMs)) continue;
			const msg = normalizeMessage(message);
			normalizedMessages.push(msg);
			// Early-exit once predicate is satisfied (mirrors GmailEmailAdapter).
			if (predicate?.(msg)) break;
		}

		return normalizedMessages;
	}
}
