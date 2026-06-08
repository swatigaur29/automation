import { resolve } from 'node:path';
import { config } from 'dotenv';

config({ quiet: true });

const platformEnv = process.env.PLATFORM ?? '';

if (!isPlatformName(platformEnv)) {
	throw new Error("'PLATFORM' must be 'Android' or 'iOS'");
}

const IOS_TARGET_DEVICE = 'device';
const IOS_TARGET_SIMULATOR = 'simulator';

export const ARTIFACT_HOST_CONFIG = Object.freeze({
	desiredVersion:
		process.env.NATIVE_VERSION ?? process.env.MOBILE_VERSION ?? null,
	downloadRoot: resolve(process.cwd(), 'builds', platformEnv.toLowerCase()),
	iosTarget: platformEnv === 'iOS' ? determineIosBuildTarget() : null,
	platform: platformEnv,
});

/**
 * @param {unknown} value
 * @returns {value is 'Android' | 'iOS'}
 */
function isPlatformName(value) {
	switch (value) {
		case 'Android':
		case 'iOS':
			return true;
	}

	return false;
}

/**
 * @returns {import('./artifact-host.types').IosTarget}
 */
function determineIosBuildTarget() {
	const override =
		process.env.APPIUM_IOS_BUILD_TARGET ??
		process.env.IOS_BUILD_TARGET ??
		process.env.NATIVE_IOS_TARGET;

	if (override) {
		const normalized = override.trim().toLowerCase();

		switch (normalized) {
			case 'device':
			case 'real':
			case 'physical':
				return IOS_TARGET_DEVICE;

			case 'sim':
			case 'simulator':
				return IOS_TARGET_SIMULATOR;
		}
	}

	const udid = process.env.APPIUM_UDID;

	if (typeof udid !== 'string') return IOS_TARGET_SIMULATOR;

	const normalized = udid.trim();

	if (!normalized.length) return IOS_TARGET_SIMULATOR;
	if (/^[0-9a-f]{40}$/i.test(normalized)) return IOS_TARGET_DEVICE;
	if (/^[0-9a-f]{8}-[0-9a-f]{16}$/i.test(normalized)) return IOS_TARGET_DEVICE;

	if (
		/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
			normalized,
		)
	) {
		return IOS_TARGET_SIMULATOR;
	}

	return IOS_TARGET_SIMULATOR;
}
