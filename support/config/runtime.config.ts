export type BrowserName = 'chromium' | 'firefox' | 'msedge' | 'webkit';
export type Platform = 'native' | 'web';
export type DevicePlatform = 'Android' | 'iOS' | 'Web';
export type WebFormFactor = 'desktop' | 'mobile';

export const BROWSERS: ReadonlyArray<BrowserName> = Object.freeze([
	'chromium',
	'firefox',
	'msedge',
	'webkit',
]);

export const PLATFORMS: ReadonlyArray<Platform> = Object.freeze([
	'web',
	'native',
]);

export const DEVICE_PLATFORMS: ReadonlyArray<DevicePlatform> = Object.freeze([
	'Android',
	'iOS',
	'Web',
]);

export const CONFIG = Object.freeze({
	browsers: BROWSERS,
	parallel: 4,
	platforms: PLATFORMS,
	s3Bucket: 'qa-test-reports',
	s3Prefix: 'automation',
});

export const PAYMENT_PROVIDER_FEATURE_FLAGS: Record<string, string> = {
	braintree: 'braintree',
	gr4vy: 'gr4vy',
};

export const CHECKOUT_FEATURE_FLAGS = {
	paymentOrchestrator: 'payment-orchestrator',
} as const;

function isBrowserName(value: unknown): value is BrowserName {
	switch (value) {
		case 'chromium':
		case 'firefox':
		case 'msedge':
		case 'webkit':
			return true;
	}

	return false;
}

/**
 * Resolves `PLATFORM` env to canonical values before any native session or page factories run.
 * Accepts case-insensitive `android` / `ios` / `web`.
 */
export function normalizeDevicePlatform(
	raw: string | undefined,
): DevicePlatform | null {
	if (raw === undefined) return null;

	const trimmed = raw.trim();
	if (trimmed === '') return null;

	const lower = trimmed.toLowerCase();
	if (lower === 'android') return 'Android';
	if (lower === 'ios') return 'iOS';
	if (lower === 'web') return 'Web';

	return null;
}

function getPlatform(): Platform {
	const device = normalizeDevicePlatform(process.env.PLATFORM);

	if (!device) return 'web';

	if (device === 'Android' || device === 'iOS') return 'native';

	return 'web';
}

function isHeadless(): boolean {
	if (!process.env.HEADLESS) return true;

	switch (process.env.HEADLESS) {
		case '0':
		case 'false':
			return false;
	}

	return true;
}

function shouldRecordVideo(): boolean {
	const value = process.env.RECORD_VIDEO;

	if (!value) return false;

	switch (value.toLowerCase()) {
		case '1':
		case 'true':
		case 'yes':
		case 'on':
			return true;
	}

	return false;
}

export const RUNTIME = Object.freeze({
	browser: isBrowserName(process.env.BROWSER)
		? process.env.BROWSER
		: 'chromium',
	device: normalizeDevicePlatform(process.env.PLATFORM) ?? 'Web',
	domain: process.env.DOMAIN,
	headless: isHeadless(),
	/** Override the the app mobile API base URL for QA/staging live lookups. */
	mobileApi: process.env.MOBILE_API,
	platform: getPlatform(),
	recordVideo: shouldRecordVideo(),
	webDeviceProfile: process.env.WEB_DEVICE,
	webFormFactor:
		process.env.WEB_FORM_FACTOR === 'mobile' ? 'mobile' : 'desktop',
});

/** Call before starting a native driver so Android vs iOS is resolved and valid (before Appium / page factories). */
export function assertNativeDevicePlatformBeforeSession(): void {
	if (RUNTIME.platform !== 'native') return;

	const device = normalizeDevicePlatform(process.env.PLATFORM);
	if (device === 'Android' || device === 'iOS') return;

	throw new Error(
		`Native PLATFORM must be Android or iOS; got: ${String(process.env.PLATFORM)}`,
	);
}
