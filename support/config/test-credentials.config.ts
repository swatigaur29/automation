const env = process.env;

export const TEST_CREDENTIALS = {
	affirm: {
		otp: env.AFFIRM_TEST_OTP ?? '123456',
		phone: env.AFFIRM_TEST_PHONE ?? '4704650619',
	},
	auth: {
		email: env.AUTH_EMAIL ?? 'qa@example.com',
		existingEmail: env.QA_LOGIN_EXISTING_EMAIL ?? 'qa+21020721@example.com',
		newUserBaseEmail: env.QA_LOGIN_NEW_USER_BASE_EMAIL ?? 'qa@example.com',
		phone: env.AUTH_PHONE ?? '',
	},
	googlePay: {
		email: env.GOOGLE_PAY_EMAIL ?? 'sgaur.contractor@example.com',
	},
	paypal: {
		email: env.PAYPAL_TEST_EMAIL ?? 'paypal-buyer@example.com',
		password: env.PAYPAL_TEST_PASSWORD ?? '',
	},
	profile: {
		existingEmail:
			env.NATIVE_PROFILE_EXISTING_EMAIL ?? 'existing.user@example.com',
	},
	resale: {
		activeListingId: env.NATIVE_RESALE_ACTIVE_LISTING_ID ?? '',
		sellerEmail: env.NATIVE_RESALE_SELLER_EMAIL ?? 'qa-resale@example.com',
	},
} as const;
