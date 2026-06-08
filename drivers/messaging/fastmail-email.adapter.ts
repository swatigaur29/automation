import { httpRequest } from '#drivers/common/http-client.js';
import { FASTMAIL } from '#support/config/inbox.config';
import { isRecord } from '#utils/object.utils';
import type { EmailAdapter, NormalizedMessage } from './message.adapter';

const JMAP_CORE = 'urn:ietf:params:jmap:core';
const JMAP_MAIL = 'urn:ietf:params:jmap:mail';

type JmapSession = {
	apiUrl?: string;
	primaryAccounts?: Record<string, string>;
	accounts?: Record<string, unknown>;
};

type JmapResponse = {
	methodResponses?: Array<[string, unknown, string]>;
};

type JmapMailbox = {
	id?: string;
	name?: string;
	role?: string;
};

type JmapEmailBodyValue = {
	value?: string;
};

type JmapEmailBodyPart = {
	partId?: string;
};

type JmapEmail = {
	bodyValues?: Record<string, JmapEmailBodyValue>;
	htmlBody?: JmapEmailBodyPart[];
	id?: string;
	receivedAt?: string;
	subject?: string;
	textBody?: JmapEmailBodyPart[];
	to?: Array<{ email?: string }>;
};

let cachedInboxId: string | null = null;
let cachedSession: JmapSession | null = null;

export function clearFastmailCache(): void {
	cachedInboxId = null;
	cachedSession = null;
}

function requireApiToken(): string {
	if (!FASTMAIL.apiToken) {
		throw new Error('Missing `FASTMAIL_API_TOKEN` for FastMail inbox access.');
	}

	return FASTMAIL.apiToken;
}

async function getSession(): Promise<JmapSession> {
	if (cachedSession) return cachedSession;

	const token = requireApiToken();

	const session = await httpRequest<JmapSession>(FASTMAIL.sessionUrl, {
		headers: { Authorization: `Bearer ${token}` },
		method: 'GET',
	});

	if (!session || !isRecord(session) || typeof session.apiUrl !== 'string') {
		throw new Error('FastMail JMAP session did not return an apiUrl.');
	}

	cachedSession = session;

	return session;
}

async function getAccountId(): Promise<string> {
	const session = await getSession();

	const accountId = session.primaryAccounts?.[JMAP_MAIL];

	if (accountId) return accountId;

	const fallback = session.accounts
		? Object.keys(session.accounts)[0]
		: undefined;

	if (!fallback) {
		throw new Error('FastMail JMAP session did not include an account id.');
	}

	return fallback;
}

function getMethodResponse<T>(
	response: JmapResponse,
	expectedName: string,
	tag: string,
): T {
	const methodResponses = response.methodResponses ?? [];
	const match = methodResponses.find((item) => item[2] === tag);

	if (!match) {
		throw new Error(`FastMail JMAP missing response for ${expectedName}.`);
	}

	const [name, payload] = match;

	if (name === 'error') {
		if (isRecord(payload)) {
			const description =
				typeof payload.description === 'string' ? payload.description : '';
			const type = typeof payload.type === 'string' ? payload.type : 'unknown';

			throw new Error(`FastMail JMAP error (${type}) ${description}`.trim());
		}

		throw new Error('FastMail JMAP returned an error response.');
	}

	if (name !== expectedName) {
		throw new Error(
			`FastMail JMAP expected ${expectedName} but received ${name}.`,
		);
	}

	return payload as T;
}

async function requestJmap(
	methodCalls: Array<[string, Record<string, unknown>, string]>,
): Promise<JmapResponse> {
	const token = requireApiToken();
	const session = await getSession();

	const response = await httpRequest<JmapResponse>(session.apiUrl ?? '', {
		body: JSON.stringify({
			methodCalls,
			using: [JMAP_CORE, JMAP_MAIL],
		}),
		headers: {
			Authorization: `Bearer ${token}`,
			'Content-Type': 'application/json',
		},
		method: 'POST',
	});

	if (!response || !isRecord(response)) {
		throw new Error('FastMail JMAP response was not valid JSON.');
	}

	return response;
}

async function getInboxId(): Promise<string> {
	if (cachedInboxId) return cachedInboxId;

	const accountId = await getAccountId();
	const response = await requestJmap([
		[
			'Mailbox/get',
			{ accountId, properties: ['id', 'name', 'role'] },
			'inbox-0',
		],
	]);

	const payload = getMethodResponse<{ list?: JmapMailbox[] }>(
		response,
		'Mailbox/get',
		'inbox-0',
	);

	const list = Array.isArray(payload.list) ? payload.list : [];

	const inbox = list.find(
		(mailbox) =>
			mailbox.role === 'inbox' || mailbox.name?.toLowerCase() === 'inbox',
	);

	if (!inbox?.id) {
		throw new Error('FastMail inbox mailbox not found.');
	}

	cachedInboxId = inbox.id;

	return inbox.id;
}

async function* getMessageIds(): AsyncGenerator<string> {
	const accountId = await getAccountId();
	const inboxId = await getInboxId();
	let position = 0;

	for (;;) {
		const response = await requestJmap([
			[
				'Email/query',
				{
					accountId,
					filter: { inMailbox: inboxId },
					limit: FASTMAIL.maxResults,
					position,
					sort: [{ isAscending: false, property: 'receivedAt' }],
				},
				'query-0',
			],
		]);

		const payload = getMethodResponse<{ ids?: string[] }>(
			response,
			'Email/query',
			'query-0',
		);

		const ids = Array.isArray(payload.ids) ? payload.ids : [];

		for (const id of ids) {
			if (typeof id !== 'string' || id.length === 0) continue;

			yield id;
		}

		if (ids.length < FASTMAIL.maxResults) break;

		position += ids.length;
	}
}

function resolveBody(
	message: JmapEmail,
	parts: JmapEmailBodyPart[] | undefined,
): string | undefined {
	if (!parts) return undefined;

	for (const part of parts) {
		const partId = part.partId;
		if (!partId) continue;

		const body = message.bodyValues?.[partId];

		if (body && typeof body.value === 'string') return body.value;
	}

	return undefined;
}

function normalizeMessage(message: JmapEmail): NormalizedMessage {
	const to = (message.to ?? [])
		.map((recipient) => recipient.email?.toLowerCase())
		.filter((email): email is string => Boolean(email));

	return {
		html: resolveBody(message, message.htmlBody),
		id: message.id,
		raw: message,
		subject: message.subject ?? '',
		text: resolveBody(message, message.textBody),
		to,
	};
}

function isTooOld(message: JmapEmail, onlyAfterMs: number): boolean {
	if (typeof message.receivedAt !== 'string') return false;

	const receivedAtMs = new Date(message.receivedAt).getTime();

	return !Number.isNaN(receivedAtMs) && receivedAtMs < onlyAfterMs;
}

async function fetchMessagesByIds(ids: string[]): Promise<JmapEmail[]> {
	if (ids.length === 0) return [];

	const accountId = await getAccountId();
	const response = await requestJmap([
		[
			'Email/get',
			{
				accountId,
				fetchHTMLBodyValues: true,
				fetchTextBodyValues: true,
				ids,
				properties: [
					'id',
					'receivedAt',
					'subject',
					'to',
					'bodyValues',
					'htmlBody',
					'textBody',
				],
			},
			'get-0',
		],
	]);

	const payload = getMethodResponse<{ list?: JmapEmail[] }>(
		response,
		'Email/get',
		'get-0',
	);

	const list = Array.isArray(payload.list) ? payload.list : [];

	return list;
}

export class FastmailEmailAdapter implements EmailAdapter {
	async purgeInbox(): Promise<void> {
		const accountId = await getAccountId();
		const CHUNK = 500;
		const buffer: string[] = [];

		for await (const id of getMessageIds()) {
			buffer.push(id);

			if (buffer.length < CHUNK) continue;

			const response = await requestJmap([
				[
					'Email/set',
					{ accountId, destroy: buffer.splice(0, buffer.length) },
					'destroy-0',
				],
			]);
			getMethodResponse(response, 'Email/set', 'destroy-0');
		}

		if (buffer.length) {
			const response = await requestJmap([
				['Email/set', { accountId, destroy: buffer }, 'destroy-0'],
			]);

			getMethodResponse(response, 'Email/set', 'destroy-0');
		}
	}

	async fetchMessages(
		predicate?: (msg: NormalizedMessage) => boolean,
		opts?: { onlyAfterMs?: number },
	): Promise<NormalizedMessage[]> {
		const messages: NormalizedMessage[] = [];
		const CHUNK = 50;
		const buffer: string[] = [];

		const appendMessages = async (ids: string[]): Promise<boolean> => {
			const rawMessages = await fetchMessagesByIds(ids);

			for (const rawMessage of rawMessages) {
				if (opts?.onlyAfterMs && isTooOld(rawMessage, opts.onlyAfterMs)) {
					continue;
				}

				const message = normalizeMessage(rawMessage);
				messages.push(message);

				if (predicate?.(message)) return true;
			}

			return false;
		};

		for await (const id of getMessageIds()) {
			buffer.push(id);

			if (buffer.length < CHUNK) continue;

			if (await appendMessages(buffer.splice(0))) return messages;
		}

		if (buffer.length) {
			await appendMessages(buffer);
		}

		return messages;
	}
}
