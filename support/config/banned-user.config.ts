const env = process.env;

export const BANNED_USER = Object.freeze({
	email: env.BANNED_USER_EMAIL ?? '',
	phone: env.BANNED_USER_PHONE ?? '',
});

export function requireBannedUserEmail(): string {
	if (BANNED_USER.email.trim() === '') {
		throw new Error(
			'BANNED_USER_EMAIL is required for native banned-user purchase automation. Configure a pre-banned account fixture before running this scenario.',
		);
	}
	return BANNED_USER.email;
}
