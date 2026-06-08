import { RUNTIME } from '#support/config/runtime.config';

/**
 * Validates that the current device is Android or iOS and returns the appropriate selector.
 * @param androidSelectors - Selectors for Android platform
 * @param iosSelectors - Selectors for iOS platform
 * @param contextName - Context name for error messages (e.g., "auth page", "checkout page")
 * @returns The appropriate selector object based on the current device
 * @throws Error if device is not Android or iOS
 */
export function getNativeSelectors<
	TAndroid extends Record<string, unknown>,
	TiOS extends Record<string, unknown>,
>(
	androidSelectors: TAndroid,
	iosSelectors: TiOS,
	contextName: string,
): TAndroid | TiOS {
	const device = RUNTIME.device;
	if (device !== 'Android' && device !== 'iOS') {
		throw new Error(
			`Native ${contextName} requires Android or iOS; PLATFORM is ${String(device)}.`,
		);
	}
	return device === 'Android' ? androidSelectors : iosSelectors;
}
