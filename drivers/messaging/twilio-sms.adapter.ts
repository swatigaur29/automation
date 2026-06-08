import { SMS } from '#support/config/sms.config';
import { httpRequest } from '../common/http-client';
import type { NormalizedSms, SmsAdapter } from './message.adapter';

type TwilioMessage = {
	body: string;
	date_created?: string;
	date_sent?: string | null;
	date_updated?: string;
	direction?: string;
	from: string;
	sid: string;
	status?: string;
	to: string;
	[key: string]: unknown;
};

type TwilioListResponse = {
	messages: TwilioMessage[];
	next_page_uri?: string | null;
};

type NoUndefinedField<T> = {
	[P in keyof T]-?: NoUndefinedField<NonNullable<T[P]>>;
};

function getConfig(): NoUndefinedField<typeof SMS> {
	if (!SMS.accountSid) throw new Error('TWILIO_ACCOUNT_SID is not set');
	if (!SMS.authToken) throw new Error('TWILIO_AUTH_TOKEN is not set');
	if (!SMS.baseUrl) throw new Error('TWILIO_BASE_URL is not set');

	if (!/^https:\/\//i.test(SMS.baseUrl)) {
		throw new Error('TWILIO_BASE_URL must start with https://');
	}

	return {
		accountSid: SMS.accountSid,
		authToken: SMS.authToken,
		baseUrl: SMS.baseUrl,
	};
}

function basicAuthHeader(user: string, pass: string): string {
	const token = Buffer.from(`${user}:${pass}`).toString('base64');
	return `Basic ${token}`;
}

function normalizeSms(message: TwilioMessage): NormalizedSms {
	return {
		body: message.body ?? '',
		createdAt: message.date_created ?? undefined,
		from: message.from ?? '',
		id: message.sid,
		raw: message,
		status: message.status ?? undefined,
		to: message.to ?? '',
	};
}

const US_PHONE_DIGITS = 10;
const US_PHONE_DIGITS_WITH_COUNTRY_CODE = 11;
const US_COUNTRY_CODE_DIGIT = '1';

/** Normalize to E.164 for Twilio API (e.g. +17473494115). Strips non-digits and adds US country code if 10 digits. */
function toE164(value: string): string {
	const digits = value.replace(/\D/g, '');
	if (digits.length === US_PHONE_DIGITS) {
		return `+${US_COUNTRY_CODE_DIGIT}${digits}`;
	}
	if (digits.length === US_PHONE_DIGITS_WITH_COUNTRY_CODE) {
		if (digits.startsWith(US_COUNTRY_CODE_DIGIT)) {
			return `+${digits}`;
		}
	}
	if (value.startsWith('+') && digits.length >= US_PHONE_DIGITS) {
		return `+${digits}`;
	}
	// Fail fast: do not return +${value} (can contain spaces/parentheses). Require valid digit length.
	if (digits.length < US_PHONE_DIGITS) {
		throw new Error(
			`toE164: invalid phone (too few digits after stripping non-digits). value length=${value.length} digits length=${digits.length}`,
		);
	}
	// More than 11 digits or 11 digits not starting with US country code: return sanitized E.164
	return `+${digits}`;
}

function sortByDateDesc(a?: string | null, b?: string | null): number {
	const ta = a ? Date.parse(a) : 0;
	const tb = b ? Date.parse(b) : 0;

	return tb - ta;
}

export class TwilioSmsAdapter implements SmsAdapter {
	async fetchSmsForNumber(toNumber: string): Promise<NormalizedSms[]> {
		const { accountSid, authToken, baseUrl } = getConfig();
		const to = encodeURIComponent(toE164(toNumber));
		const url = `${baseUrl}/2010-04-01/Accounts/${accountSid}/Messages.json?To=${to}`;
		const auth = basicAuthHeader(accountSid, authToken);
		const timeout = 30_000;

		try {
			const response = await httpRequest<TwilioListResponse>(url, {
				headers: { Authorization: auth },
				method: 'GET',
				timeout,
			});

			if (!response) {
				throw new Error('Empty response from Twilio API');
			}

			const messages = response.messages ?? [];

			messages.sort((a, b) =>
				sortByDateDesc(a.date_created ?? null, b.date_created ?? null),
			);

			return messages.map(normalizeSms);
		} catch (error) {
			const message = error instanceof Error ? error.message : String(error);

			throw new Error(
				`Failed to fetch SMS messages from Twilio API for ${toE164(
					toNumber,
				)} (${url}): ${message}`,
			);
		}
	}
}
