import type { NormalizedSms } from '#drivers/messaging/message.adapter';

const APP_VERIFICATION_CODE_PATTERN = /verification code is:\s*(\d+)/i;

export function extractSmsCodeFromBody(
	smsOrBody: NormalizedSms | string,
): string | null {
	const body = typeof smsOrBody === 'string' ? smsOrBody : smsOrBody.body;
	const match = body.match(APP_VERIFICATION_CODE_PATTERN);
	return match?.[1] ?? null;
}
