import { strict as assert } from 'node:assert';
import { Given, Then } from '@cucumber/cucumber';
import { ensureNativeDevice } from '#support/native.utils';
import type { World } from '#support/world';

const APP_FOREGROUND_TIMEOUT_MS = 20_000;
const APP_STABILITY_TIMEOUT_MS = 5_000;

function getExpectedBundleId(): string | undefined {
	// biome-ignore lint/style/noProcessEnv: Test harness relies on runtime environment values.
	return process.env.APPIUM_BUNDLE_ID;
}

Given('the the app iOS app launches', async function (this: World) {
	ensureNativeDevice.call(this, 'iOS', 'the app iOS demo steps');

	if (typeof this.adapter.launchApp !== 'function') {
		throw new Error('Appium adapter does not support launching native apps.');
	}

	await this.adapter.launchApp();

	const launched =
		(await this.adapter.waitForAppLaunch?.({
			timeoutMs: APP_FOREGROUND_TIMEOUT_MS,
		})) ?? true;

	assert.ok(launched, 'Expected the the app iOS app to reach the foreground.');
});

Then('the the app iOS app is running', async function (this: World) {
	ensureNativeDevice.call(this, 'iOS', 'the app iOS demo steps');

	const identifier = this.adapter.getAppIdentifier?.();
	const expectedBundleId = getExpectedBundleId();

	if (expectedBundleId) {
		assert.strictEqual(
			identifier,
			expectedBundleId,
			`Expected the the app iOS bundle identifier to equal '${expectedBundleId}'.`,
		);
	} else {
		assert.ok(
			identifier && identifier.trim().length > 0,
			'Expected the the app iOS bundle identifier to be defined.',
		);
	}

	const inForeground =
		(await this.adapter.waitForAppLaunch?.({
			timeoutMs: APP_STABILITY_TIMEOUT_MS,
		})) ?? true;

	assert.ok(
		inForeground,
		'Expected the the app iOS app to remain in the foreground.',
	);
});
