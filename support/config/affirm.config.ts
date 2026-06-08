export const AFFIRM = Object.freeze({
	testFirstName: process.env.AFFIRM_TEST_FIRST_NAME ?? 'John',
	testLastName: process.env.AFFIRM_TEST_LAST_NAME ?? 'Doe',
	testMobile: process.env.AFFIRM_TEST_MOBILE ?? '4704650619',
	testOtp: process.env.AFFIRM_TEST_OTP ?? '123456',
});
