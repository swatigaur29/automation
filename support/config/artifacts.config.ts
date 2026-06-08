const DEFAULT_FAILURE_SCREENSHOT_TIMEOUT_MS = 1_000;

function optionalBoolean(value: string | undefined): boolean | undefined {
	if (value === undefined || value.trim() === '') return undefined;

	switch (value.toLowerCase()) {
		case '1':
		case 'true':
		case 'yes':
		case 'on':
			return true;
		case '0':
		case 'false':
		case 'no':
		case 'off':
			return false;
	}

	throw new Error(
		`FAILURE_SCREENSHOT_WAIT_FOR_FONTS must be boolean-like; got "${value}"`,
	);
}

function optionalPositiveInteger(
	value: string | undefined,
): number | undefined {
	if (value === undefined || value.trim() === '') return undefined;

	const parsed = Number(value);

	if (!Number.isInteger(parsed) || parsed <= 0) {
		throw new Error(
			`FAILURE_SCREENSHOT_TIMEOUT_MS must be a positive integer; got "${value}"`,
		);
	}

	return parsed;
}

export const ARTIFACTS = Object.freeze({
	failureScreenshotTimeoutMs:
		optionalPositiveInteger(process.env.FAILURE_SCREENSHOT_TIMEOUT_MS) ??
		DEFAULT_FAILURE_SCREENSHOT_TIMEOUT_MS,
	failureScreenshotWaitForFonts:
		optionalBoolean(process.env.FAILURE_SCREENSHOT_WAIT_FOR_FONTS) ?? false,
});

export async function withFailureScreenshotFontPolicy<T>(
	operation: () => Promise<T>,
): Promise<T> {
	const previousNoFontsReady = process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY;

	if (!ARTIFACTS.failureScreenshotWaitForFonts) {
		process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY = '1';
	}

	try {
		return await operation();
	} finally {
		if (previousNoFontsReady === undefined) {
			delete process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY;
		} else {
			process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY = previousNoFontsReady;
		}
	}
}
