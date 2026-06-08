/**
 * @see {@link features/native/checkout/delete-card.feature}
 */

import { After, type DataTable, Given, Then, When } from '@cucumber/cucumber';
import {
	DEFAULT_BILLING_ADDRESS,
	getPaymentTestCard,
} from '#support/config/payment-cards.config';
import type { DevicePlatform } from '#support/config/runtime.config';
import { ensureNative, ensureNativeDevice } from '#support/native.utils';
import type { World } from '#support/world';

const AUTH_CONTEXT = 'Native checkout delete-card steps';
const CHECKOUT_WAIT_MS = 15_000;
const CARD_SEED_TIMEOUT_MS = 60_000;
const AUTH_EMAIL = 'qa@example.com';
const CARD_LAST4_LENGTH = 4;
const nativeDeleteCardSurface = new WeakMap<World, 'account' | 'checkout'>();
const nativeDeleteCardOffline = new WeakSet<World>();
const nativeDeletedCardLast4 = new WeakMap<World, string>();

function checkout(world: World) {
	return world.getPage('native', 'checkout');
}

function requireRowField(row: Record<string, string>, key: string): string {
	const value = row[key]?.trim();
	if (!value) {
		throw new Error(`Missing required table field: ${key}`);
	}
	return value;
}

function nativePlatformFromName(
	platformName: string,
): Extract<DevicePlatform, 'Android' | 'iOS'> {
	const normalized = platformName.trim().toLowerCase();
	if (normalized === 'android') return 'Android';
	if (normalized === 'ios') return 'iOS';
	throw new Error(`Unsupported native platform: ${platformName}`);
}

async function applyAuthState(world: World, authState: string): Promise<void> {
	ensureNative.call(world, AUTH_CONTEXT);

	switch (authState.toLowerCase()) {
		case 'authenticated': {
			await world.getPage('native', 'home').profileTab();
			await world.getPage('native', 'auth').loginButton();
			await world.getPage('native', 'auth').loginAsNewUser(AUTH_EMAIL);
			await world.getPage('native', 'home').buyTab();
			return;
		}
		case 'unauthenticated': {
			await world.getPage('native', 'home').profileTab();
			await world.getPage('native', 'home').buyTab();
			return;
		}
		default:
			throw new Error(
				`Unknown auth_state: ${authState}. Use "authenticated" or "unauthenticated".`,
			);
	}
}

async function completeAuthentication(world: World): Promise<void> {
	await applyAuthState(world, 'authenticated');
	await world.getPage('native', 'home').profileTab();
}

async function verifyNativeDefaultPaymentMethod(
	world: World,
	paymentMethod: string,
): Promise<void> {
	await checkout(world).verifyPaymentOptionVisibleByName(
		paymentMethod.replace(/^"|"$/g, ''),
		true,
		CHECKOUT_WAIT_MS,
	);
}

function cardDetails(dataTable: DataTable) {
	return dataTable.hashes().map((row) => ({
		cardType: requireRowField(row, 'Card type'),
		displayText: row['Display text'],
		last4: requireRowField(row, 'Card Last 4'),
	}));
}

async function seedNativeCard(
	world: World,
	cardType: string,
	provider: string = 'Braintree',
): Promise<void> {
	const card = getPaymentTestCard(provider, cardType);
	await world.getPage('native', 'home').profileTab();
	await world.getPage('native', 'account').openPaymentMethods();
	await world.getPage('native', 'account').pressAddCreditOrDebitCard();
	await checkout(world).waitForAddCreditCardModalToRender(CHECKOUT_WAIT_MS);
	await checkout(world).addCardFromKeyValueMap(
		[
			['Card Number', card.number],
			['Expiry', card.expiry],
			['CVV', card.cvv],
			['First Name', DEFAULT_BILLING_ADDRESS.firstName],
			['Last Name', DEFAULT_BILLING_ADDRESS.lastName],
			['Street Address', DEFAULT_BILLING_ADDRESS.streetAddress],
			['Address', DEFAULT_BILLING_ADDRESS.streetAddress],
			['Apt/Unit', DEFAULT_BILLING_ADDRESS.apartment],
			['City', DEFAULT_BILLING_ADDRESS.city],
			['Country', DEFAULT_BILLING_ADDRESS.country],
			['State', DEFAULT_BILLING_ADDRESS.state],
			['Postal Code', DEFAULT_BILLING_ADDRESS.zipCode],
			['Zip Code', DEFAULT_BILLING_ADDRESS.zipCode],
			['Save', 'true'],
		],
		true,
		true,
		CARD_SEED_TIMEOUT_MS,
	);
}

async function navigateToNativeCheckout(world: World): Promise<void> {
	await world.getPage('native', 'home').buyTab();
	await world
		.getPage('native', 'listing')
		.selectTicketsForNativeCheckout(world.getPage('native', 'home'));
	await world.getPage('native', 'listingDetail').navigateToCheckoutScreen();
	await checkout(world).waitForPageLoad(CHECKOUT_WAIT_MS);
}

async function restoreNativeDeleteCardSurface(world: World): Promise<void> {
	switch (nativeDeleteCardSurface.get(world)) {
		case 'checkout':
			await navigateToNativeCheckout(world);
			return;
		case 'account':
			await world.getPage('native', 'home').profileTab();
			await world
				.getPage('native', 'account')
				.waitForPaymentMethodsSection(CHECKOUT_WAIT_MS);
			return;
		default:
			return;
	}
}

Given(
	'the native delete-card user is {word}',
	async function (this: World, authState: string) {
		await applyAuthState(this, authState);
	},
);

Given(
	'the native delete-card user is {word} on the {word} platform',
	async function (this: World, authState: string, platformName: string) {
		ensureNativeDevice.call(
			this,
			nativePlatformFromName(platformName),
			AUTH_CONTEXT,
		);
		await applyAuthState(this, authState);
	},
);

Given(
	'the native delete-card user completed authentication',
	async function (this: World) {
		await completeAuthentication(this);
	},
);

Given(
	'the native delete-card user completed authentication on the {word} platform',
	async function (this: World, platformName: string) {
		ensureNativeDevice.call(
			this,
			nativePlatformFromName(platformName),
			AUTH_CONTEXT,
		);
		await completeAuthentication(this);
	},
);

Given('the native user is on the checkout page', async function (this: World) {
	ensureNative.call(this, AUTH_CONTEXT);
	await checkout(this).waitForPageLoad(CHECKOUT_WAIT_MS);
	nativeDeleteCardSurface.set(this, 'checkout');
});

Given('the native user is on the account page', async function (this: World) {
	ensureNative.call(this, AUTH_CONTEXT);
	await this.getPage('native', 'home').profileTab();
	await this.getPage('native', 'account').waitForPaymentMethodsSection(
		CHECKOUT_WAIT_MS,
	);
	nativeDeleteCardSurface.set(this, 'account');
});

Given(
	'the native user stored the following card in the account:',
	{ timeout: 120_000 },
	async function (this: World, dataTable: DataTable): Promise<void> {
		ensureNative.call(this, AUTH_CONTEXT);
		const [row] = dataTable.hashes();
		if (!row) {
			throw new Error('Expected one card row to seed');
		}
		await seedNativeCard(
			this,
			requireRowField(row, 'Card type'),
			row['Payment provider'],
		);
		await restoreNativeDeleteCardSurface(this);
	},
);

Given(
	'the native user stored the following cards in the account:',
	{ timeout: 240_000 },
	async function (this: World, dataTable: DataTable): Promise<void> {
		ensureNative.call(this, AUTH_CONTEXT);
		for (const row of dataTable.hashes()) {
			await seedNativeCard(
				this,
				requireRowField(row, 'Card type'),
				row['Payment provider'],
			);
		}
		await restoreNativeDeleteCardSurface(this);
	},
);

Given(
	'Apple Pay {word} on the device',
	async function (this: World, applePaySetting: string) {
		ensureNativeDevice.call(this, 'iOS', AUTH_CONTEXT);
		if (applePaySetting.toLowerCase() === 'enabled') {
			await checkout(this).waitForApplePayOption(CHECKOUT_WAIT_MS);
			return;
		}
		throw new Error(
			`Unsupported Apple Pay setting for automation: ${applePaySetting}`,
		);
	},
);

Given(
	'the native saved card appears as the default payment method',
	async function (this: World) {
		ensureNative.call(this, AUTH_CONTEXT);
		await checkout(this).waitForPaymentMethodSection(CHECKOUT_WAIT_MS);
	},
);

When(
	'the native user presses the {string} section',
	async function (this: World, sectionName: string) {
		ensureNative.call(this, AUTH_CONTEXT);
		switch (sectionName) {
			case 'Payment':
				await checkout(this).clickPaymentMethodSection();
				return;
			case 'Payment Methods':
				await this.getPage('native', 'account').openPaymentMethods();
				return;
			default:
				throw new Error(`Unsupported native section: ${sectionName}`);
		}
	},
);

Then(
	'the "Payment Method" modal becomes visible within {int} milliseconds',
	async function (this: World, timeoutMs: number) {
		ensureNative.call(this, AUTH_CONTEXT);
		await checkout(this).waitForPaymentMethodModal(timeoutMs);
	},
);

Given('the "Payment Method" modal is open', async function (this: World) {
	ensureNative.call(this, AUTH_CONTEXT);
	await checkout(this).waitForPaymentMethodModal(CHECKOUT_WAIT_MS);
});

Then(
	'the "Payment Method" modal shows the following card details:',
	async function (this: World, dataTable: DataTable) {
		ensureNative.call(this, AUTH_CONTEXT);
		await checkout(this).verifyPaymentMethodListCardDetails(
			cardDetails(dataTable),
		);
	},
);

Then(
	'the native user sees the {string} button at the top left corner of the page',
	async function (this: World, buttonName: string) {
		ensureNative.call(this, AUTH_CONTEXT);
		if (buttonName !== 'Edit') {
			throw new Error(`Unsupported native button: ${buttonName}`);
		}
		await checkout(this).pressEditPaymentMethodLink();
		await checkout(this).waitForEditPaymentMethodModalToRender(
			CHECKOUT_WAIT_MS,
		);
		await checkout(this).closeEditPaymentMethodModal();
	},
);

Then(
	'the {string} page becomes visible within {int} milliseconds',
	async function (this: World, pageName: string, timeoutMs: number) {
		ensureNative.call(this, AUTH_CONTEXT);
		if (pageName !== 'Payment Methods') {
			throw new Error(`Unsupported native page: ${pageName}`);
		}
		await checkout(this).waitForPaymentMethodsScreen(timeoutMs);
	},
);

Given(
	'the {string} page becomes visible',
	async function (this: World, pageName: string) {
		ensureNative.call(this, AUTH_CONTEXT);
		if (pageName !== 'Payment Methods') {
			throw new Error(`Unsupported native page: ${pageName}`);
		}
		await checkout(this).waitForPaymentMethodsScreen(CHECKOUT_WAIT_MS);
	},
);

Then(
	'the {string} page shows the following card details:',
	async function (this: World, pageName: string, dataTable: DataTable) {
		ensureNative.call(this, AUTH_CONTEXT);
		if (pageName !== 'Payment Methods') {
			throw new Error(`Unsupported native page: ${pageName}`);
		}
		await checkout(this).verifyPaymentMethodListCardDetails(
			cardDetails(dataTable),
		);
	},
);

When(
	'the native user opens the edit payment controls',
	async function (this: World) {
		ensureNative.call(this, AUTH_CONTEXT);
		await checkout(this).pressEditPaymentMethodLink();
		await checkout(this).waitForEditPaymentMethodModalToRender(
			CHECKOUT_WAIT_MS,
		);
	},
);

When(
	'the native user presses the delete button for the card ending in {int}',
	async function (this: World, last4: number) {
		ensureNative.call(this, AUTH_CONTEXT);
		const digits = String(last4).padStart(CARD_LAST4_LENGTH, '0');
		nativeDeletedCardLast4.set(this, digits);
		await checkout(this).deleteCardByLast4(digits);
	},
);

Then(
	'the native deleted card no longer appears in the payment method list',
	async function (this: World) {
		ensureNative.call(this, AUTH_CONTEXT);
		const last4 = nativeDeletedCardLast4.get(this);
		if (!last4) {
			throw new Error('No deleted card last4 was captured');
		}
		await checkout(this).waitForSavedCardToDisappear(last4, CHECKOUT_WAIT_MS);
	},
);

Then(
	'the native deleted card no longer appears in the payment method list on the checkout page',
	async function (this: World) {
		ensureNative.call(this, AUTH_CONTEXT);
		const last4 = nativeDeletedCardLast4.get(this);
		if (!last4) {
			throw new Error('No deleted card last4 was captured');
		}
		await checkout(this).waitForSavedCardToDisappear(last4, CHECKOUT_WAIT_MS);
	},
);

Then(
	'the native user presses the {string} modal close button',
	async function (this: World, modalName: string) {
		ensureNative.call(this, AUTH_CONTEXT);
		if (modalName !== 'Payment Method') {
			throw new Error(`Unsupported native modal: ${modalName}`);
		}
		await checkout(this).closePaymentMethodModal();
	},
);

Then(
	/^the native user sees the (.+) payment method selected by default on the "([^"]+)" page$/,
	async function (this: World, paymentMethod: string, pageName: string) {
		ensureNative.call(this, AUTH_CONTEXT);
		if (!['Payment Method', 'Payment Methods'].includes(pageName)) {
			throw new Error(`Unsupported native page: ${pageName}`);
		}
		await verifyNativeDefaultPaymentMethod(this, paymentMethod);
	},
);

Then(
	/^the native user sees the (.+) payment method selected by default on the "([^"]+)" modal$/,
	async function (this: World, paymentMethod: string, modalName: string) {
		ensureNative.call(this, AUTH_CONTEXT);
		if (modalName !== 'Payment Method') {
			throw new Error(`Unsupported native modal: ${modalName}`);
		}
		await verifyNativeDefaultPaymentMethod(this, paymentMethod);
	},
);

Then(
	/^the native user sees the (.+) payment method selected by default on the checkout page$/,
	async function (this: World, paymentMethod: string) {
		ensureNative.call(this, AUTH_CONTEXT);
		await verifyNativeDefaultPaymentMethod(this, paymentMethod);
	},
);

Then('the native user goes to the checkout page', async function (this: World) {
	ensureNative.call(this, AUTH_CONTEXT);
	await this.getPage('native', 'home').buyTab();
	await this.getPage('native', 'listing').selectTicketsForNativeCheckout(
		this.getPage('native', 'home'),
	);
	await this.getPage('native', 'listingDetail').navigateToCheckoutScreen();
	await checkout(this).waitForPageLoad(CHECKOUT_WAIT_MS);
});

Given(
	'the native user performs a swipe left operation for the card row ending in {int}',
	async function (this: World, last4: number) {
		ensureNative.call(this, AUTH_CONTEXT);
		await checkout(this).swipeCardRowLeftByLast4(
			String(last4).padStart(CARD_LAST4_LENGTH, '0'),
		);
	},
);

Given(
	'the native checkout network connection becomes {word}',
	async function (this: World, state: string) {
		ensureNative.call(this, AUTH_CONTEXT);
		const normalizedState = state.toLowerCase();
		if (!['available', 'unavailable'].includes(normalizedState)) {
			throw new Error(
				`Unsupported native network state: ${state}. Use "available" or "unavailable".`,
			);
		}
		const offline = normalizedState === 'unavailable';
		await checkout(this).setNetworkOffline(offline);
		if (offline) {
			nativeDeleteCardOffline.add(this);
		} else {
			nativeDeleteCardOffline.delete(this);
		}
	},
);

Then(
	'the native user sees the {string} modal with the message:',
	async function (this: World, modalName: string, message: string) {
		ensureNative.call(this, AUTH_CONTEXT);
		await checkout(this).waitForErrorModal(
			modalName,
			message,
			CHECKOUT_WAIT_MS,
		);
	},
);

Then(
	'the native user sees the {string} modal with message:',
	async function (this: World, modalName: string, message: string) {
		ensureNative.call(this, AUTH_CONTEXT);
		await checkout(this).waitForErrorModal(
			modalName,
			message,
			CHECKOUT_WAIT_MS,
		);
	},
);

Then(
	'the native user no longer sees the {string} modal with the message:',
	async function (this: World, modalName: string, message: string) {
		ensureNative.call(this, AUTH_CONTEXT);
		await checkout(this).waitForErrorModalToDisappear(
			modalName,
			message,
			CHECKOUT_WAIT_MS,
		);
	},
);

Then(
	'the native user no longer sees the {string} modal with message:',
	async function (this: World, modalName: string, message: string) {
		ensureNative.call(this, AUTH_CONTEXT);
		await checkout(this).waitForErrorModalToDisappear(
			modalName,
			message,
			CHECKOUT_WAIT_MS,
		);
	},
);

Given('the user continues to the checkout page', async function (this: World) {
	ensureNativeDevice.call(this, 'Android', AUTH_CONTEXT);

	await this.getPage('native', 'listingDetail').navigateToCheckoutScreen();
	await checkout(this).waitForPageLoad(CHECKOUT_WAIT_MS);
	nativeDeleteCardSurface.set(this, 'checkout');
});

When(
	'the user opens the checkout {string} section',
	async function (this: World, sectionName: string) {
		ensureNativeDevice.call(this, 'Android', AUTH_CONTEXT);

		if (sectionName !== 'Payment') {
			throw new Error(`Unsupported checkout section: ${sectionName}`);
		}

		await checkout(this).clickPaymentMethodSection();
	},
);

Then(
	'the {string} modal is visible within {int} milliseconds',
	async function (this: World, modalName: string, timeoutMs: number) {
		ensureNativeDevice.call(this, 'Android', AUTH_CONTEXT);

		if (modalName !== 'Payment Method') {
			throw new Error(`Unsupported native modal: ${modalName}`);
		}

		await checkout(this).waitForPaymentMethodModal(timeoutMs);
	},
);

Then(
	'the {string} modal shows available payment options',
	async function (this: World, modalName: string) {
		ensureNativeDevice.call(this, 'Android', AUTH_CONTEXT);

		if (modalName !== 'Payment Method') {
			throw new Error(`Unsupported native modal: ${modalName}`);
		}

		await checkout(this).waitForPaymentOptions(CHECKOUT_WAIT_MS);
	},
);

Then(
	'the {string} modal shows the following payment options:',
	async function (this: World, modalName: string, dataTable: DataTable) {
		ensureNativeDevice.call(this, 'Android', AUTH_CONTEXT);

		if (modalName !== 'Payment Method') {
			throw new Error(`Unsupported native modal: ${modalName}`);
		}

		for (const row of dataTable.hashes()) {
			await checkout(this).verifyPaymentOptionVisibleByName(
				requireRowField(row, 'Payment method'),
				true,
				CHECKOUT_WAIT_MS,
			);
		}
	},
);

After({ tags: '@native and @checkout' }, async function (this: World) {
	if (!nativeDeleteCardOffline.has(this)) return;

	await checkout(this).setNetworkOffline(false);
	nativeDeleteCardOffline.delete(this);
});
