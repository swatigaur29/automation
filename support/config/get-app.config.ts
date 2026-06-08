function normalizeEnv(value: string | undefined): string | undefined {
	const normalized = value?.trim();
	return normalized ? normalized : undefined;
}

export const GET_APP = Object.freeze({
	smsBodyIncludes:
		normalizeEnv(process.env.GET_APP_SMS_BODY_INCLUDES) ?? 'download',
	testPhone: normalizeEnv(process.env.GET_APP_TEST_PHONE),
});
