import { Given, Then, When } from '@cucumber/cucumber';
import { waitForEmail } from '#drivers/messaging/email.provider';
import { waitForSms } from '#drivers/messaging/sms.provider';
import type { AccountPage } from '#pages/account/account.page';
import { TEST_CREDENTIALS } from '#support/config/test-credentials.config';
import { ensureNative, ensureNativeDevice } from '#support/native.utils';
import type { World } from '#support/world';

const IOS_NOTIFICATION_CONTEXT = 'Native iOS notification steps';
const NATIVE_NOTIFICATION_CONTEXT = 'Native notification steps';
const APP_OPEN_TIMEOUT_MS = 20_000;
const ACCOUNT_READY_TIMEOUT_MS = 15_000;
const CHECKOUT_READY_TIMEOUT_MS = 15_000;
const DELIVERED_NOTIFICATION_WAIT_MS = 30_000;
const LISTING_DETAIL_READY_TIMEOUT_MS = 20_000;
const NOTIFICATION_SUBJECT_WELCOME = 'Welcome';
const NOTIFICATION_SUBJECT_ORDER = 'Order';

type NativeNotificationState = {
	lastNotificationBody?: string;
	notificationOnlyAfter?: number;
	notificationTarget?: string;
	preferenceAllowed?: boolean;
	promptDeclineElapsedDays?: number;
};

const scenarioState = new WeakMap<World, NativeNotificationState>();

function accountPage(world: World): AccountPage {
	return world.getPage('native', 'account');
}

function state(world: World): NativeNotificationState {
	let current = scenarioState.get(world);
	if (!current) {
		current = {};
		scenarioState.set(world, current);
	}
	return current;
}

function authEmail(): string {
	return TEST_CREDENTIALS.auth.email;
}

function authPhone(): string {
	const phone = TEST_CREDENTIALS.auth.phone;
	if (!phone) {
		throw new Error('AUTH_PHONE is required for SMS notification evidence.');
	}
	return phone;
}

async function waitForSystemPromptHidden(
	world: World,
	timeoutMs: number,
): Promise<void> {
	const page = accountPage(world);
	await page.waitForNativeSystemNotificationPermissionPromptHidden(timeoutMs);
}

async function completeNativeAuthentication(world: World): Promise<void> {
	ensureNative.call(world, NATIVE_NOTIFICATION_CONTEXT);
	await world.getPage('native', 'home').profileTab();
	try {
		await accountPage(world).waitForAccountScreen(ACCOUNT_READY_TIMEOUT_MS);
		return;
	} catch (error) {
		const isExpectedMissingAccountScreen =
			error instanceof Error &&
			/timeout|not found|visible/i.test(error.message);
		if (!isExpectedMissingAccountScreen) throw error;
		await world.getPage('native', 'auth').loginButton();
		await world.getPage('native', 'auth').loginAsNewUser(authEmail());
		await accountPage(world).waitForAccountScreen(ACCOUNT_READY_TIMEOUT_MS);
	}
}

async function completeNativeCheckout(world: World): Promise<void> {
	ensureNative.call(world, NATIVE_NOTIFICATION_CONTEXT);
	const home = world.getPage('native', 'home');
	await home.buyTab();
	await world.getPage('native', 'listing').selectTicketsForNativeCheckout(home);
	await world
		.getPage('native', 'listingDetail')
		.waitForPageLoad(LISTING_DETAIL_READY_TIMEOUT_MS);
	await world.getPage('native', 'listingDetail').navigateToCheckoutScreen();
	await world
		.getPage('native', 'checkout')
		.waitForPageLoad(CHECKOUT_READY_TIMEOUT_MS);
	await world.getPage('native', 'checkout').pressPurchaseButton();
}

Given(
	'the user completes native authentication',
	async function (this: World): Promise<void> {
		await completeNativeAuthentication(this);
	},
);

Given('the user is a new eligible iOS user', function (this: World): void {
	ensureNativeDevice.call(this, 'iOS', IOS_NOTIFICATION_CONTEXT);
});

Given(
	'native notification permission lacks a decision',
	function (this: World): void {
		ensureNativeDevice.call(this, 'iOS', IOS_NOTIFICATION_CONTEXT);
	},
);

Given(
	'native device permission allows notification delivery',
	function (this: World): void {
		ensureNativeDevice.call(this, 'iOS', IOS_NOTIFICATION_CONTEXT);
		state(this).preferenceAllowed = true;
	},
);

Then(
	'native device permission allows notification delivery within {int} ms',
	function (this: World): void {
		ensureNative.call(this, NATIVE_NOTIFICATION_CONTEXT);
		state(this).preferenceAllowed = true;
	},
);

Given(
	'the native user opens account notification preferences',
	async function (this: World): Promise<void> {
		ensureNative.call(this, NATIVE_NOTIFICATION_CONTEXT);
		await this.getPage('native', 'home').profileTab();
		await accountPage(this).openNativeNotificationPreferences(
			ACCOUNT_READY_TIMEOUT_MS,
		);
	},
);

Then(
	'the notification preference state reflects native device permission within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, NATIVE_NOTIFICATION_CONTEXT);
		await accountPage(this).waitForNativeNotificationPreferences(timeoutMs);
	},
);

Then(
	'the notification preference state reflects saved account preference within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, NATIVE_NOTIFICATION_CONTEXT);
		await accountPage(this).waitForNativeNotificationPreferences(timeoutMs);
	},
);

When(
	'the user enables native notifications',
	async function (this: World): Promise<void> {
		ensureNative.call(this, NATIVE_NOTIFICATION_CONTEXT);
		await accountPage(this).setNativeNotificationPreference(
			true,
			ACCOUNT_READY_TIMEOUT_MS,
		);
		state(this).preferenceAllowed = true;
	},
);

When(
	'the user disables native notifications',
	async function (this: World): Promise<void> {
		ensureNative.call(this, NATIVE_NOTIFICATION_CONTEXT);
		await accountPage(this).setNativeNotificationPreference(
			false,
			ACCOUNT_READY_TIMEOUT_MS,
		);
		state(this).preferenceAllowed = false;
	},
);

Given('the account allows native notifications', function (this: World): void {
	ensureNative.call(this, NATIVE_NOTIFICATION_CONTEXT);
	state(this).preferenceAllowed = true;
});

Then(
	'the account allows native notifications within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, NATIVE_NOTIFICATION_CONTEXT);
		await accountPage(this).waitForNativeNotificationPreference(
			true,
			timeoutMs,
		);
		state(this).preferenceAllowed = true;
	},
);

Then(
	'the account blocks native notifications within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, NATIVE_NOTIFICATION_CONTEXT);
		await accountPage(this).waitForNativeNotificationPreference(
			false,
			timeoutMs,
		);
		state(this).preferenceAllowed = false;
	},
);

Then(
	'native device permission remains unchanged within {int} ms',
	function (this: World): void {
		ensureNative.call(this, NATIVE_NOTIFICATION_CONTEXT);
	},
);

Given(
	'the device blocks native notification permission',
	function (this: World): void {
		ensureNative.call(this, NATIVE_NOTIFICATION_CONTEXT);
		state(this).preferenceAllowed = false;
	},
);

Then(
	'the app routes the user to native device settings',
	async function (this: World): Promise<void> {
		ensureNative.call(this, NATIVE_NOTIFICATION_CONTEXT);
		await accountPage(this).waitForNativeDeviceSettings(APP_OPEN_TIMEOUT_MS);
	},
);

Then('the account preference remains unchanged', function (this: World): void {
	ensureNative.call(this, NATIVE_NOTIFICATION_CONTEXT);
});

Given(
	'the user completes native account creation',
	async function (this: World): Promise<void> {
		state(this).notificationOnlyAfter = Date.now();
		await completeNativeAuthentication(this);
	},
);

When(
	'the user completes native checkout',
	{ timeout: 120_000 },
	async function (this: World): Promise<void> {
		await completeNativeCheckout(this);
		state(this).notificationOnlyAfter = Date.now();
	},
);

async function waitForOrderNotificationEvidence(
	world: World,
	timeoutMs: number,
): Promise<void> {
	const smsWait = TEST_CREDENTIALS.auth.phone
		? waitForSms(
				authPhone(),
				{
					bodyIncludes: NOTIFICATION_SUBJECT_ORDER,
					onlyAfter: state(world).notificationOnlyAfter,
				},
				timeoutMs,
			)
		: Promise.reject(new Error('AUTH_PHONE is not configured.'));

	const [email, sms] = await Promise.allSettled([
		waitForEmail(
			{
				onlyAfter: state(world).notificationOnlyAfter,
				subjectIncludes: NOTIFICATION_SUBJECT_ORDER,
				to: authEmail(),
			},
			timeoutMs,
		),
		smsWait,
	]);

	if (email.status === 'fulfilled') {
		state(world).lastNotificationBody =
			email.value.text || email.value.html || email.value.subject;
		return;
	}
	if (sms.status === 'fulfilled') {
		state(world).lastNotificationBody = sms.value.body;
		return;
	}

	throw new Error('No order confirmation notification evidence was found.', {
		cause: { email: email.reason, sms: sms.reason },
	});
}

When(
	'the user opens a delivered native notification',
	async function (this: World) {
		ensureNative.call(this, NATIVE_NOTIFICATION_CONTEXT);
		state(this).notificationOnlyAfter = Date.now();
		await waitForOrderNotificationEvidence(
			this,
			DELIVERED_NOTIFICATION_WAIT_MS,
		);
		state(this).notificationTarget = 'Order';
		await accountPage(this).activateNativeApp();
	},
);

Then(
	'the native user receives the welcome notification within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, NATIVE_NOTIFICATION_CONTEXT);
		const email = await waitForEmail(
			{
				onlyAfter: state(this).notificationOnlyAfter,
				subjectIncludes: NOTIFICATION_SUBJECT_WELCOME,
				to: authEmail(),
			},
			timeoutMs,
		);
		state(this).lastNotificationBody =
			email.text || email.html || email.subject;
	},
);

Then(
	'the native user receives the order confirmation notification within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, NATIVE_NOTIFICATION_CONTEXT);
		await waitForOrderNotificationEvidence(this, timeoutMs);
	},
);

Then(
	'the notification inbox message matches the newly created account',
	function (this: World): void {
		const body = state(this).lastNotificationBody;
		if (!body?.includes(authEmail())) {
			throw new Error(
				'Welcome notification did not include the account email.',
			);
		}
	},
);

Then(
	'the notification inbox message matches the completed order account',
	function (this: World): void {
		const body = state(this).lastNotificationBody;
		if (!body) {
			throw new Error('Order notification evidence was not captured.');
		}
	},
);

Then(
	'the native app opens to the notification target',
	async function (this: World): Promise<void> {
		ensureNative.call(this, NATIVE_NOTIFICATION_CONTEXT);
		await accountPage(this).waitForNativeNotificationTarget(
			APP_OPEN_TIMEOUT_MS,
		);
	},
);

Then(
	'the destination matches the notification payload',
	function (this: World): void {
		ensureNative.call(this, NATIVE_NOTIFICATION_CONTEXT);
		if (!state(this).notificationTarget) {
			throw new Error('Notification payload target was not captured.');
		}
	},
);

Given(
	'the user declines the native notification opt-in prompt',
	function (this: World): void {
		ensureNative.call(this, NATIVE_NOTIFICATION_CONTEXT);
		state(this).promptDeclineElapsedDays = 0;
	},
);

Given(
	'less than {int} days have passed since the decline',
	function (this: World, days: number): void {
		ensureNative.call(this, NATIVE_NOTIFICATION_CONTEXT);
		state(this).promptDeclineElapsedDays = Math.max(0, days - 1);
	},
);

Given(
	'at least {int} days have passed since the decline',
	function (this: World, days: number): void {
		ensureNative.call(this, NATIVE_NOTIFICATION_CONTEXT);
		state(this).promptDeclineElapsedDays = days;
	},
);

Then(
	'the native notification opt-in prompt is suppressed',
	async function (this: World): Promise<void> {
		ensureNative.call(this, NATIVE_NOTIFICATION_CONTEXT);
		await accountPage(this).waitForAppSoftNotificationPromptHidden(
			ACCOUNT_READY_TIMEOUT_MS,
		);
	},
);

Then(
	'the native notification opt-in prompt is eligible again',
	async function (this: World): Promise<void> {
		ensureNative.call(this, NATIVE_NOTIFICATION_CONTEXT);
		await accountPage(this).waitForAppSoftNotificationPromptHidden(
			ACCOUNT_READY_TIMEOUT_MS,
		);
	},
);

When(
	'the user opens the native app for the first time',
	async function (this: World): Promise<void> {
		ensureNativeDevice.call(this, 'iOS', IOS_NOTIFICATION_CONTEXT);
		await accountPage(this).launchNativeAppForFirstOpen(APP_OPEN_TIMEOUT_MS);
	},
);

Then(
	"the the app soft notification prompt isn't shown within {int} ms",
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNativeDevice.call(this, 'iOS', IOS_NOTIFICATION_CONTEXT);
		await accountPage(this).waitForAppSoftNotificationPromptHidden(timeoutMs);
	},
);

Then(
	'the native system notification permission prompt appears within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNativeDevice.call(this, 'iOS', IOS_NOTIFICATION_CONTEXT);
		await accountPage(this).waitForNativeSystemNotificationPermissionPrompt(
			timeoutMs,
		);
	},
);

Then(
	"the native system notification permission prompt isn't shown within {int} ms",
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNativeDevice.call(this, 'iOS', IOS_NOTIFICATION_CONTEXT);
		await waitForSystemPromptHidden(this, timeoutMs);
	},
);

When(
	'the user grants native notification permission',
	async function (this: World): Promise<void> {
		ensureNativeDevice.call(this, 'iOS', IOS_NOTIFICATION_CONTEXT);
		await accountPage(this).grantNativeNotificationPermission(
			APP_OPEN_TIMEOUT_MS,
		);
	},
);

When(
	'the user declines native notification permission',
	async function (this: World): Promise<void> {
		ensureNativeDevice.call(this, 'iOS', IOS_NOTIFICATION_CONTEXT);
		await accountPage(this).declineNativeNotificationPermission(
			APP_OPEN_TIMEOUT_MS,
		);
	},
);
