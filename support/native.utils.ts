import { type DevicePlatform, RUNTIME } from '#support/config/runtime.config';
import type { World } from '#support/world';

/**
 * Ensures that the current platform is native.
 * Throws an error with a descriptive message if the platform is not native.
 * @param context - Optional context name for the error message (e.g., "auth state steps", "checkout steps")
 */
export function ensureNative(this: World, context?: string): void {
	if (this.platform === 'native') return;
	const contextMessage = context ? `${context} require` : 'These steps require';
	throw new Error(
		`${contextMessage} the native driver (set PLATFORM=Android or PLATFORM=iOS).`,
	);
}

/**
 * Ensures native driver and that {@link RUNTIME.device} matches the OS these steps target.
 * Keeps PLATFORM / device checks out of step definition files.
 */
export function ensureNativeDevice(
	this: World,
	expected: Extract<DevicePlatform, 'Android' | 'iOS'>,
	context?: string,
): void {
	ensureNative.call(this, context);
	if (RUNTIME.device === expected) return;

	const label = context ? `${context} require` : 'These steps require';
	throw new Error(
		`${label} PLATFORM=${expected} (RUNTIME.device is ${RUNTIME.device}).`,
	);
}
