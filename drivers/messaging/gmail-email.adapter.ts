import { type gmail_v1, google } from 'googleapis';
import { GMAIL } from '#support/config/inbox.config';
import type { EmailAdapter, NormalizedMessage } from './message.adapter';
import {
	extractRecipients,
	extractSubject,
	type HeaderArrayItem,
	toHeaderMap,
} from './utils/email-parse';

const BASE64_GROUP_SIZE = 4;
const BASE64_PAD_FOR_REMAINDER: Record<number, string> = {
	2: '==',
	3: '=',
};

const STATUS_FORBIDDEN = 403;
const STATUS_UNAUTHORIZED = 401;

type Message = {
	historyId: NonNullable<gmail_v1.Schema$Message['historyId']> | null;
	id: NonNullable<gmail_v1.Schema$Message['id']>;
	internalDate: NonNullable<gmail_v1.Schema$Message['internalDate']> | null;
	labelIds: NonNullable<gmail_v1.Schema$Message['labelIds']>;
	payload: NonNullable<gmail_v1.Schema$Message['payload']> | null;
	sizeEstimate: NonNullable<gmail_v1.Schema$Message['sizeEstimate']> | null;
	snippet: NonNullable<gmail_v1.Schema$Message['snippet']> | null;
	threadId: NonNullable<gmail_v1.Schema$Message['threadId']> | null;
};

let cachedClient: gmail_v1.Gmail | undefined;

function makeOauthClient(): gmail_v1.Gmail {
	const oauth2 = new google.auth.OAuth2();
	oauth2.setCredentials({ access_token: GMAIL.accessToken });
	cachedClient = google.gmail({ auth: oauth2, version: 'v1' });

	return cachedClient;
}

function makeServiceAccountClient(): gmail_v1.Gmail {
	cachedClient = google.gmail({
		auth: new google.auth.JWT({
			keyFile: GMAIL.serviceAccountKeyfile,
			scopes: GMAIL.scopes,
			subject: GMAIL.serviceAccountSubject,
		}),
		version: 'v1',
	});

	return cachedClient;
}

function getClient(): gmail_v1.Gmail {
	if (cachedClient) return cachedClient;
	if (GMAIL.accessToken) return makeOauthClient();

	if (!GMAIL.serviceAccountKeyfile) {
		throw new Error(
			'No Gmail credentials. Set `GMAIL_ACCESS_TOKEN` or `GMAIL_SA_KEYFILE`',
		);
	}

	return makeServiceAccountClient();
}

function rethrowIfAuthError(error: unknown): void {
	if (!error) return;

	let status: number | null = null;

	if (typeof error === 'object' && 'code' in error) status = Number(error.code);

	if (typeof error === 'object' && 'response' in error) {
		if (
			typeof error.response === 'object' &&
			error.response &&
			'status' in error.response
		)
			status = Number(error.response.status);
	}

	if (status === STATUS_FORBIDDEN || status === STATUS_UNAUTHORIZED) {
		throw new Error(
			'`GMAIL_ACCESS_TOKEN` is invalid or expired. Refresh the token and retry.',
		);
	}

	console.warn('Could not perform Gmail action', error);
}

function decodeBase64Url(input: string | null): string | undefined {
	if (!input) return undefined;

	try {
		const base64String = input.replace(/-/g, '+').replace(/_/g, '/');
		const remainder = base64String.length % BASE64_GROUP_SIZE;
		const padding = BASE64_PAD_FOR_REMAINDER[remainder] ?? '';

		return Buffer.from(base64String + padding, 'base64').toString('utf8');
	} catch {
		return undefined;
	}
}

// header parsing moved to shared utils (toHeaderMap, extractRecipients, extractSubject)

function findPart(
	part: gmail_v1.Schema$MessagePart | null,
	mimeTypePrefix: string,
): string | undefined {
	if (!part) return undefined;

	if (part.mimeType?.toLowerCase().startsWith(mimeTypePrefix)) {
		return decodeBase64Url(part.body?.data ?? null);
	}

	for (const childPart of part.parts ?? []) {
		const foundPart = findPart(childPart, mimeTypePrefix);

		if (foundPart) return foundPart;
	}

	return undefined;
}

function normalizeMessage(message: Message): NormalizedMessage {
	const headerMap = toHeaderMap(
		(message.payload?.headers ?? []).filter(
			(header): header is HeaderArrayItem => !!header.name,
		),
	);

	return {
		html: findPart(message.payload, 'text/html'),
		id: message.id,
		raw: message,
		subject: extractSubject(headerMap),
		text: findPart(message.payload, 'text/plain'),
		to: extractRecipients(headerMap),
	};
}

async function* getMessageIds(q?: string): AsyncGenerator<string> {
	const client = getClient();

	let pageToken: string | undefined;

	do {
		try {
			const response = await client.users.messages.list({
				labelIds: ['INBOX'],
				maxResults: GMAIL.maxResults,
				pageToken,
				q,
				userId: GMAIL.userId,
			});

			for (const message of response.data.messages ?? []) {
				if (typeof message.id !== 'string') continue;
				if (message.id.length === 0) continue;

				yield message.id;
			}

			pageToken = response.data.nextPageToken ?? undefined;
		} catch (error) {
			rethrowIfAuthError(error);
		}
	} while (pageToken);
}

async function getMessage(messageId: string): Promise<Message> {
	const client = getClient();

	let data: gmail_v1.Schema$Message | null = null;

	try {
		const response = await client.users.messages.get({
			format: 'full',
			id: messageId,
			userId: GMAIL.userId,
		});

		data = response.data;
	} catch (error) {
		rethrowIfAuthError(error);
	}

	if (!data) {
		throw new Error(`No Gmail message response for id '${messageId}'`);
	}

	if (!data.id) {
		throw new Error(`Unexpected Gmail message response for id '${messageId}'`);
	}

	return {
		historyId: data.historyId ?? null,
		id: data.id,
		internalDate: data.internalDate ?? null,
		labelIds: data.labelIds ?? [],
		payload: data.payload ?? null,
		sizeEstimate: data.sizeEstimate ?? null,
		snippet: data.snippet ?? null,
		threadId: data.threadId ?? null,
	};
}

export class GmailEmailAdapter implements EmailAdapter {
	async purgeInbox(): Promise<void> {
		const gmail = getClient();
		const CHUNK = 1_000;
		const buffer: string[] = [];

		for await (const id of getMessageIds()) {
			buffer.push(id);

			if (buffer.length < CHUNK) continue;

			try {
				await gmail.users.messages.batchDelete({
					requestBody: { ids: buffer.splice(0, buffer.length) },
					userId: GMAIL.userId,
				});
			} catch (error) {
				rethrowIfAuthError(error);
			}
		}

		if (buffer.length) {
			try {
				await gmail.users.messages.batchDelete({
					requestBody: { ids: buffer },
					userId: GMAIL.userId,
				});
			} catch (error) {
				rethrowIfAuthError(error);
			}
		}
	}

	async fetchMessages(
		predicate?: (msg: NormalizedMessage) => boolean,
		opts?: { onlyAfterMs?: number },
	): Promise<NormalizedMessage[]> {
		const normalizedMessages: NormalizedMessage[] = [];
		const MS_PER_SECOND = 1_000;
		const q = opts?.onlyAfterMs
			? `after:${Math.floor(opts.onlyAfterMs / MS_PER_SECOND)}`
			: undefined;

		for await (const messageId of getMessageIds(q)) {
			try {
				const rawMessage = await getMessage(messageId);
				const msg = normalizeMessage(rawMessage);
				normalizedMessages.push(msg);
				if (predicate?.(msg)) break;
			} catch (error) {
				rethrowIfAuthError(error);
			}
		}

		return normalizedMessages;
	}
}
