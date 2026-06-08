const inboxHttpUrl =
	process.env.INBOX_HTTP_URL ??
	process.env.MAILHOG_HTTP_URL ??
	'http://localhost:8025';

const INBOX_DRIVER = process.env.INBOX_DRIVER ?? 'mailhog';

export { INBOX_DRIVER };

export const MAILHOG = Object.freeze({
	baseUrl: inboxHttpUrl,
});

export const INBOX = Object.freeze({
	httpUrl: inboxHttpUrl,
	magicLinkSubject: process.env.INBOX_MAGIC_LINK_SUBJECT,
	purgeBefore: process.env.INBOX_PURGE_BEFORE === '1',
});

const defaultMaxResults = 50;
const maxInboxResults = Number(process.env.INBOX_MAX_RESULTS);

export const GMAIL = Object.freeze({
	accessToken: process.env.GMAIL_ACCESS_TOKEN ?? '',
	maxResults:
		Number.isFinite(maxInboxResults) && maxInboxResults > 0
			? maxInboxResults
			: defaultMaxResults,
	scopes: !process.env.GMAIL_SCOPES
		? ['https://www.googleapis.com/auth/gmail.modify']
		: process.env.GMAIL_SCOPES.split(/[\s,]+/)
				.map((value) => value.trim())
				.filter(Boolean),
	serviceAccountKeyfile: process.env.GMAIL_SA_KEYFILE,
	serviceAccountSubject: process.env.GMAIL_SA_USER,
	userId: process.env.GMAIL_USER_ID ?? 'me',
});

export const FASTMAIL = Object.freeze({
	apiToken: process.env.FASTMAIL_API_TOKEN ?? '',
	maxResults:
		Number.isFinite(maxInboxResults) && maxInboxResults > 0
			? maxInboxResults
			: defaultMaxResults,
	sessionUrl:
		process.env.FASTMAIL_SESSION_URL ??
		'https://api.fastmail.com/.well-known/jmap',
});
