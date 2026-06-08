import { Given, Then, When } from '@cucumber/cucumber';
import { RUNTIME } from '#support/config/runtime.config';
import { ensureNative } from '#support/native.utils';
import type { World } from '#support/world';

const DEFAULT_AUTH_EMAIL = 'qa@example.com';
const CONTACT_INFO_TIMEOUT_MS = 5_000;
const CHECKOUT_STATE_TIMEOUT_MS = 5_000;
const NATIVE_CHECKOUT_SETUP_TIMEOUT_MS = 20_000;
const PROVIDER_MODAL_TIMEOUT_MS = 2_000;
const PROVIDER_MODAL_CLOSE_TIMEOUT_MS = 1_000;

function normalizeAuthState(
	authState: string,
): 'authenticated' | 'unauthenticated' {
	const normalized = authState.trim().toLowerCase();
	if (normalized === 'authenticated' || normalized === 'logged in')
		return 'authenticated';
	if (normalized === 'unauthenticated' || normalized === 'logged out')
		return 'unauthenticated';
	throw new Error(`Unsupported Venmo auth state: "${authState}"`);
}

function expectedDeviceName(platform: string): 'Android' | 'iOS' {
	const normalized = platform.trim().toLowerCase();
	if (normalized.includes('android')) return 'Android';
	if (normalized.includes('ios')) return 'iOS';
	throw new Error(`Unsupported native device platform: "${platform}"`);
}

async function applyAuthState(world: World, authState: string): Promise<void> {
	const state = normalizeAuthState(authState);
	if (world.platform === 'native') {
		await world.getPage('native', 'home').profileTab();
		await world
			.getPage('native', 'auth')
			.ensureLoggedOutFromNativeProfile(CHECKOUT_STATE_TIMEOUT_MS);
		if (state === 'authenticated') {
			await world.getPage('native', 'auth').loginButton();
			await world.getPage('native', 'auth').loginAsNewUser(DEFAULT_AUTH_EMAIL);
		}
		await navigateNativeCheckout(world);
		return;
	}

	if (state === 'authenticated') {
		await world
			.getPage(world.platform, 'auth')
			.loginAsNewUser(DEFAULT_AUTH_EMAIL);
		return;
	}

	await world
		.getPage(world.platform, 'checkout')
		.verifyCheckoutVisible(CHECKOUT_STATE_TIMEOUT_MS);
}

async function navigateNativeCheckout(world: World): Promise<void> {
	const home = world.getPage('native', 'home');
	await home.buyTab();
	await world.getPage('native', 'listing').selectTicketsForNativeCheckout(home);
	await world
		.getPage('native', 'listingDetail')
		.waitForPageLoad(NATIVE_CHECKOUT_SETUP_TIMEOUT_MS);
	await world.getPage('native', 'listingDetail').navigateToCheckoutScreen();
	await world
		.getPage('native', 'checkout')
		.verifyCheckoutVisible(CHECKOUT_STATE_TIMEOUT_MS);
}

async function launchNativeApp(world: World, context: string): Promise<void> {
	if (typeof world.adapter.launchApp !== 'function') {
		throw new Error(`${context} requires launchApp support`);
	}
	if (typeof world.adapter.resetAppState !== 'function') {
		throw new Error(`${context} requires resetAppState support`);
	}
	if (typeof world.adapter.waitForAppLaunch !== 'function') {
		throw new Error(`${context} requires waitForAppLaunch support`);
	}
	await world.adapter.resetAppState();
	await world.adapter.launchApp();
	const launched = await world.adapter.waitForAppLaunch({
		requireStateQuery: true,
		timeoutMs: 30_000,
	});
	if (!launched) {
		throw new Error(`${context} did not return the app to the foreground`);
	}
	await navigateNativeCheckout(world);
}

Given(
	/^the native user is on (?:an? )?(Android|iOS) platform device$/,
	function (this: World, platform: string): void {
		ensureNative.call(this, 'Native Venmo checkout steps');
		const expected = expectedDeviceName(platform);
		if (RUNTIME.device !== expected) {
			throw new Error(
				`Scenario requires ${expected}; current PLATFORM resolves to ${RUNTIME.device}`,
			);
		}
	},
);

Given(
	/^the native user is (logged in|logged out)$/,
	async function (this: World, authState: string): Promise<void> {
		ensureNative.call(this, 'Native Venmo checkout steps');
		await applyAuthState(this, authState);
	},
);

Given(
	'the native user starts from a fresh install',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native Venmo checkout steps');
		await launchNativeApp(this, 'Native Venmo fresh-install setup');
	},
);

Given(
	'the native user remains logged out',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native Venmo checkout steps');
		await applyAuthState(this, 'logged out');
	},
);

Given('the Venmo provider becomes unavailable', function (this: World): void {
	ensureNative.call(this, 'Native Venmo checkout steps');
	throw new Error(
		'Venmo provider-unavailable native fixture is not configured for automation.',
	);
});

Given(
	'the native user canceled a previous Venmo payment flow',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native Venmo checkout steps');
		const checkout = this.getPage(this.platform, 'checkout');
		await checkout.clickPaymentMethodSection();
		await checkout.choosePaymentOption('Venmo');
		await checkout.clickButton('Pay with Venmo');
		await checkout.waitForProviderModal('Venmo', PROVIDER_MODAL_TIMEOUT_MS);
		await checkout.cancelProviderPayment('Venmo');
		await checkout.verifyProviderModalClosed(
			'Venmo',
			PROVIDER_MODAL_CLOSE_TIMEOUT_MS,
		);
	},
);

Given(
	"the device doesn't support Venmo payments",
	function (this: World): void {
		ensureNative.call(this, 'Native Venmo checkout steps');
		if (RUNTIME.device === 'Android') return;
		throw new Error(
			`Venmo unsupported-platform automation requires Android; current PLATFORM resolves to ${RUNTIME.device}.`,
		);
	},
);

Then(
	'the native user sees the "Payment Method" modal within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, 'Native Venmo checkout steps');
		await this.getPage(this.platform, 'checkout').waitForPaymentMethodModal(
			timeoutMs,
		);
	},
);

Then(
	'the native user sees the {word} payment option within {int} ms',
	async function (
		this: World,
		paymentMethod: string,
		timeoutMs: number,
	): Promise<void> {
		ensureNative.call(this, 'Native Venmo checkout steps');
		await this.getPage(
			this.platform,
			'checkout',
		).verifyPaymentOptionVisibleByName(paymentMethod, true, timeoutMs);
	},
);

Then(
	"the native user doesn't see the Venmo payment option",
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native Venmo checkout steps');
		await this.getPage(
			this.platform,
			'checkout',
		).verifyPaymentOptionVisibleByName('Venmo', false);
	},
);

Then(
	'the native user sees other available payment methods',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native Venmo checkout steps');
		await this.getPage(
			this.platform,
			'checkout',
		).verifyOtherPaymentMethodAvailable('Venmo');
	},
);

Then(
	'the native user sees the submit button text change to {string}',
	async function (this: World, expectedText: string): Promise<void> {
		ensureNative.call(this, 'Native Venmo checkout steps');
		await this.getPage(this.platform, 'checkout').verifyPlaceOrderButtonText(
			expectedText,
		);
	},
);

When(
	'the native user presses on {string} button',
	async function (this: World, buttonText: string): Promise<void> {
		ensureNative.call(this, 'Native Venmo checkout steps');
		await this.getPage(this.platform, 'checkout').clickButton(buttonText);
	},
);

Then(
	'the native user sees the Venmo provider modal within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, 'Native Venmo checkout steps');
		await this.getPage(this.platform, 'checkout').waitForProviderModal(
			'Venmo',
			timeoutMs,
		);
	},
);

When(
	'the native user authorizes the payment in the {string} modal',
	async function (this: World, providerName: string): Promise<void> {
		ensureNative.call(this, 'Native Venmo checkout steps');
		await this.getPage(this.platform, 'checkout').authorizeProviderPayment(
			providerName,
		);
	},
);

When(
	'the native user cancels the payment in the {string} modal',
	async function (this: World, providerName: string): Promise<void> {
		ensureNative.call(this, 'Native Venmo checkout steps');
		await this.getPage(this.platform, 'checkout').cancelProviderPayment(
			providerName,
		);
	},
);

Then(
	'the native user sees the {string} modal close within {int} ms',
	async function (
		this: World,
		providerName: string,
		timeoutMs: number,
	): Promise<void> {
		ensureNative.call(this, 'Native Venmo checkout steps');
		await this.getPage(this.platform, 'checkout').verifyProviderModalClosed(
			providerName,
			timeoutMs,
		);
	},
);

When(
	'the native user returns to the the app app',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native Venmo checkout steps');
		if (!this.adapter.launchApp) {
			throw new Error('Native adapter must implement launchApp.');
		}
		await this.adapter.launchApp();
	},
);

When(
	'the native user submits contact details if prompted',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native Venmo checkout steps');
		await this.getPage(
			this.platform,
			'checkout',
		).fillContactInformationIfPresent(
			'QA',
			'Buyer',
			'7075631267',
			CONTACT_INFO_TIMEOUT_MS,
		);
	},
);

Then(
	'the native Venmo checkout shows the {string} page within {int} ms',
	async function (
		this: World,
		pageName: string,
		timeoutMs: number,
	): Promise<void> {
		ensureNative.call(this, 'Native Venmo checkout steps');
		const checkout = this.getPage(this.platform, 'checkout');
		if (pageName === 'Order Confirmation') {
			await checkout.verifyOrderConfirmationPage(timeoutMs);
			return;
		}
		if (pageName === 'Checkout') {
			await checkout.verifyCheckoutVisible(timeoutMs);
			return;
		}
		throw new Error(`Unsupported native Venmo page assertion: "${pageName}"`);
	},
);

Then(
	'the native user sees a recoverable checkout error message',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native Venmo checkout steps');
		await this.getPage(
			this.platform,
			'checkout',
		).verifyRecoverableCheckoutError();
	},
);
