/**
 * @see {@link features/web/account/get-app.feature}
 */

// Steps also used in this feature but implemented in other files:
// - "the user completes authentication" → steps/web/checkout/paypal-checkout.steps.ts

import { Given, Then, When } from '@cucumber/cucumber';
import { waitForSms } from '#drivers/messaging/sms.provider';
import type { AccountPage } from '#pages/account/account.page';
import type { AuthPage } from '#pages/auth/auth.page';
import { GET_APP } from '#support/config/get-app.config';
import { RUNTIME } from '#support/config/runtime.config';
import type { World } from '#support/world';

const GET_APP_SMS_TIMEOUT_MS = 30_000;
const GET_APP_SMS_STEP_BUFFER_MS = 5_000;
const GET_APP_SMS_TIME_FLOOR_MS = 1_000;
const getAppState = new WeakMap<World, { sendStartedAt?: number }>();
const ANDROID_WEB_DEVICE_PATTERN = /android|galaxy|nexus|pixel/;
const IOS_WEB_DEVICE_PATTERN = /iphone|ipad/;

function assertResult(result: { success: boolean; error?: string }): void {
	if (!result.success) throw new Error(result.error ?? 'step failed');
}

function getState(world: World): { sendStartedAt?: number } {
	let state = getAppState.get(world);
	if (!state) {
		state = {};
		getAppState.set(world, state);
	}
	return state;
}

function getConfiguredTestPhone(): string {
	const phone = GET_APP.testPhone?.trim();
	if (!phone) {
		throw new Error('GET_APP_TEST_PHONE environment variable is required');
	}
	return phone;
}

function assertMobileWebDevice(device: string): void {
	if (RUNTIME.webFormFactor !== 'mobile') {
		throw new Error(
			'Mobile-web get-app scenarios must run with WEB_FORM_FACTOR=mobile',
		);
	}

	const profile = RUNTIME.webDeviceProfile ?? '';
	const normalizedDevice = device.toLowerCase();
	const normalizedProfile = profile.toLowerCase();
	if (normalizedDevice !== 'ios' && normalizedDevice !== 'android') {
		throw new Error(`Unsupported mobile browser device: ${device}`);
	}

	const expectedProfile =
		normalizedDevice === 'ios'
			? IOS_WEB_DEVICE_PATTERN.test(normalizedProfile)
			: ANDROID_WEB_DEVICE_PATTERN.test(normalizedProfile);

	if (!expectedProfile) {
		throw new Error(
			`Mobile-web get-app scenario for ${device} requires WEB_DEVICE to match that browser family; got ${profile || 'unset'}.`,
		);
	}
}

Given(
	'the user goes to the {string} page',
	{ timeout: 60_000 },
	async function (this: World, pageToken: string) {
		const result = await (
			this.getPage(this.platform, 'account') as AccountPage
		).navigateToPage(pageToken);
		assertResult(result);
	},
);

Given(
	'the user logs in as a new user',
	{ timeout: 60_000 },
	async function (this: World): Promise<void> {
		await (this.getPage(this.platform, 'auth') as AuthPage).loginFromHomePage(
			'qa@example.com',
		);
	},
);

Given(
	'the user opens the the app website in a {string} mobile browser',
	function (device: string) {
		assertMobileWebDevice(device);
	},
);

When(
	'the user presses the "Get the App" option in the {string}',
	{ timeout: 60_000 },
	async function (this: World, location: string): Promise<void> {
		const result = await (
			this.getPage(this.platform, 'account') as AccountPage
		).openGetAppModal(location);
		assertResult(result);
	},
);

Then(
	'the user sees the "Get the App" modal',
	async function (this: World): Promise<void> {
		const result = await (
			this.getPage(this.platform, 'account') as AccountPage
		).verifyGetAppModal();
		assertResult(result);
	},
);

Then(
	'the "Get the App" modal appears within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		const result = await (
			this.getPage(this.platform, 'account') as AccountPage
		).verifyGetAppModalWithin(timeoutMs);
		assertResult(result);
	},
);

When(
	'the user enters a valid phone number in the phone input field',
	async function (this: World): Promise<void> {
		const result = await (
			this.getPage(this.platform, 'account') as AccountPage
		).enterPhoneNumber(getConfiguredTestPhone());
		assertResult(result);
	},
);

When(
	'the user enters a {string} in the phone input field',
	async function (this: World, phone: string): Promise<void> {
		const result = await (
			this.getPage(this.platform, 'account') as AccountPage
		).enterPhoneNumber(phone);
		assertResult(result);
	},
);

When(
	'the user presses the send link button',
	async function (this: World): Promise<void> {
		// Backdate slightly so provider clock skew cannot exclude the new SMS.
		getState(this).sendStartedAt = Date.now() - GET_APP_SMS_TIME_FLOOR_MS;
		const result = await (
			this.getPage(this.platform, 'account') as AccountPage
		).pressSendLink();
		assertResult(result);
	},
);

Then(
	'the user sees the Sent modal with emoji and the message within {int} ms:',
	async function (
		this: World,
		timeoutMs: number,
		docString: string,
	): Promise<void> {
		const message = docString.trim();
		const result = await (
			this.getPage(this.platform, 'account') as AccountPage
		).verifySentConfirmationWithin(message, timeoutMs);
		assertResult(result);
	},
);

Then(
	'the user receives the get-app download link by SMS within {int} ms',
	{ timeout: GET_APP_SMS_TIMEOUT_MS + GET_APP_SMS_STEP_BUFFER_MS },
	async function (this: World, timeoutMs: number): Promise<void> {
		const { sendStartedAt } = getState(this);
		if (!sendStartedAt) {
			throw new Error('Get-app SMS wait started before the send-link action.');
		}

		const sms = await waitForSms(
			getConfiguredTestPhone(),
			{ bodyIncludes: GET_APP.smsBodyIncludes, onlyAfter: sendStartedAt },
			timeoutMs,
		);

		if (!/https?:\/\/\S+/i.test(sms.body)) {
			throw new Error(
				`Expected get-app SMS ${sms.id || 'unknown'} to include a download link.`,
			);
		}
	},
);

Then(
	'the user sees the "Please enter a valid phone number" error message within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		const result = await (
			this.getPage(this.platform, 'account') as AccountPage
		).verifyPhoneValidationErrorWithin(timeoutMs);
		assertResult(result);
	},
);

Then(
	'the "Get the App" modal remains visible',
	async function (this: World): Promise<void> {
		const result = await (
			this.getPage(this.platform, 'account') as AccountPage
		).verifyGetAppModal();
		assertResult(result);
	},
);

When(
	'the user presses the {string} app store link',
	async function (this: World, linkToken: string): Promise<void> {
		const result = await (
			this.getPage(this.platform, 'account') as AccountPage
		).pressAppStoreLink(linkToken);
		assertResult(result);
	},
);

Then(
	'the user sees the {string} page to download the app',
	{ timeout: 60_000 },
	async function (this: World, linkToken: string): Promise<void> {
		const result = await (
			this.getPage(this.platform, 'account') as AccountPage
		).verifyAppStorePage(linkToken);
		assertResult(result);
	},
);

Then(
	/^the user sees the "(App Store|Google Play)" page within (\d+) ms$/,
	async function (
		this: World,
		storeName: string,
		timeoutMsRaw: string,
	): Promise<void> {
		const timeoutMs = Number(timeoutMsRaw);
		const linkToken = storeName === 'App Store' ? 'app_store' : 'google_play';
		const result = await (
			this.getPage(this.platform, 'account') as AccountPage
		).verifyAppStorePage(linkToken, timeoutMs);
		assertResult(result);
	},
);

When(
	'the user presses the get-app delivery method {string}',
	async function (this: World, method: string): Promise<void> {
		const result = await (
			this.getPage(this.platform, 'account') as AccountPage
		).dismissGetAppModal(method);
		assertResult(result);
	},
);

Then(
	'the "Get the App" modal closes',
	async function (this: World): Promise<void> {
		const result = await (
			this.getPage(this.platform, 'account') as AccountPage
		).verifyGetAppModalClosed();
		assertResult(result);
	},
);

Then(
	/^the user sees the "(?!Checkout")(?!Order Confirmation)([^"]+)" page$/,
	async function (this: World, pageToken: string): Promise<void> {
		const result = await (
			this.getPage(this.platform, 'account') as AccountPage
		).verifyOnPage(pageToken);
		assertResult(result);
	},
);

// Shared network-control steps for web scenarios.

Given(
	'the network connection becomes unavailable',
	async function (this: World) {
		if (!this.adapter.setOffline) {
			throw new Error(
				'Network offline simulation requires a web driver adapter.',
			);
		}
		await this.adapter.setOffline(true);
	},
);

Given('the network connection becomes available', async function (this: World) {
	if (!this.adapter.setOffline) {
		throw new Error('Network restoration requires a web driver adapter.');
	}
	await this.adapter.setOffline(false);
});

Given(
	'the user previously saw a network error message after attempting to get the "Get the App" link',
	function () {
		return 'pending';
	},
);

Then(
	'the user sees the inline error message within {int} ms:',
	function (_timeoutMs: number, _docString: string) {
		return 'pending';
	},
);

Then(
	'the user sees the Sent modal with the message:',
	function (_docString: string) {
		return 'pending';
	},
);
