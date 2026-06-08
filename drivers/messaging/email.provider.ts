import { Provider, type ProviderContract } from '../common/provider';
import { emailManager } from './email.manager';
import type { EmailAdapter, NormalizedMessage } from './message.adapter';

const hasHttpProtocol = /(https?:\/\/[^\s"'>]+)/i;

class EmailProvider
	extends Provider<EmailAdapter>
	implements ProviderContract<EmailAdapter>
{
	async init(): Promise<void> {
		this._adapter = await emailManager().get();
	}
}

export function getEmailProvider(): ProviderContract<EmailAdapter> {
	return new EmailProvider();
}

// General helpers (provider-level, vendor-agnostic)
export async function purgeInbox(): Promise<void> {
	const mail = await emailManager().get();
	await mail.purgeInbox();
}

export async function fetchMessages(
	predicate?: (msg: NormalizedMessage) => boolean,
	opts?: { onlyAfterMs?: number },
): Promise<NormalizedMessage[]> {
	const mail = await emailManager().get();

	return mail.fetchMessages(predicate, opts);
}

export function extractLinkFromMessage(
	message: NormalizedMessage,
	options?: { linkRegex?: RegExp },
): string | undefined {
	const source = message.html || message.text || '';
	const regex = options?.linkRegex ?? hasHttpProtocol;
	const match = source.match(regex);

	return match?.[1];
}

export async function waitForEmail(
	filters: { to?: string; subjectIncludes?: string; onlyAfter?: number },
	timeoutMs = 30_000,
	pollMs = 1000,
): Promise<NormalizedMessage> {
	const deadlineMs = Date.now() + timeoutMs;
	const recipientFilter = filters.to?.toLowerCase();
	const subjectFilter = filters.subjectIncludes?.toLowerCase();

	const predicate = (message: NormalizedMessage): boolean => {
		const recipientMatches = recipientFilter
			? message.to.some((addr) => addr.toLowerCase().includes(recipientFilter))
			: true;
		const subjectMatches = subjectFilter
			? message.subject.toLowerCase().includes(subjectFilter)
			: true;
		return recipientMatches && subjectMatches;
	};

	while (Date.now() < deadlineMs) {
		const messages = await fetchMessages(predicate, {
			onlyAfterMs: filters.onlyAfter,
		});
		const match = messages.find(predicate);

		if (match) return match;

		await new Promise<void>((resolve) => setTimeout(resolve, pollMs));
	}

	throw new Error(
		`Timeout waiting for email (${timeoutMs}ms). Filters: ${JSON.stringify(
			filters,
		)}`,
	);
}

export async function waitForMagicLink(
	filters: {
		to?: string;
		subjectIncludes?: string;
		linkRegex?: RegExp;
		onlyAfter?: number;
	},
	timeoutMs = 30_000,
): Promise<string> {
	const message = await waitForEmail(
		{
			onlyAfter: filters.onlyAfter,
			subjectIncludes: filters.subjectIncludes,
			to: filters.to,
		},
		timeoutMs,
	);

	const link = extractLinkFromMessage(message, {
		linkRegex: filters.linkRegex,
	});

	if (link) return link;

	throw new Error(
		`Magic link not found in email. Filters: ${JSON.stringify(filters)}`,
	);
}
