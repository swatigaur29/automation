import { Given, Then, When } from '@cucumber/cucumber';
import { ensureNative } from '#support/native.utils';
import type { World } from '#support/world';

const ACCOUNT_WAIT_MS = 15_000;
const SAVED_CARDS_WAIT_MS = 2_000;

function account(world: World) {
	return world.getPage(world.platform, 'account');
}

function checkout(world: World) {
	return world.getPage(world.platform, 'checkout');
}

async function openNativeAccountAddCardModal(world: World): Promise<void> {
	await account(world).openPaymentMethods();
	await account(world).pressAddCreditOrDebitCard();
}

Given(
	'the native account user authenticates',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native account add-card steps');
		await this.getPage('native', 'home').profileTab();
		await this.getPage('native', 'auth').loginButton();
		await this.getPage('native', 'auth').loginAsNewUser('qa@example.com');
	},
);

Given(
	'the native user opens the account route',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native account add-card steps');
		await this.getPage('native', 'home').profileTab();
	},
);

Given(
	'the native account page renders within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, 'Native account add-card steps');
		await account(this).waitForAccountScreen(timeoutMs);
	},
);

Given(
	'the native account user is on the account page',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native account add-card steps');
		await account(this).waitForAccountScreen(ACCOUNT_WAIT_MS);
	},
);

Given(
	'the user presses on the "Payment Methods" section',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native account add-card steps');
		await account(this).openPaymentMethods();
	},
);

Given(
	'the native account "Payment Method" list shows {string} saved cards',
	async function (this: World, savedCards: string): Promise<void> {
		ensureNative.call(this, 'Native account add-card steps');
		const normalized = savedCards.trim().toLowerCase();
		const expectNone = normalized === 'no' || normalized === '0';
		const expectSome =
			normalized === 'at least one' ||
			normalized === '1' ||
			normalized === 'one';
		if (!expectNone && !expectSome) {
			throw new Error(
				`Unknown saved_cards value: "${savedCards}". Use "no", "0", "at least one", or "1".`,
			);
		}
		if (expectSome) {
			await checkout(this).verifyStoredPaymentMethods(SAVED_CARDS_WAIT_MS);
			return;
		}
		const hasSavedCard =
			await checkout(this).hasSavedCardOnCheckout(SAVED_CARDS_WAIT_MS);
		if (hasSavedCard) {
			throw new Error(
				'Expected no saved cards, but a saved card was displayed',
			);
		}
	},
);

When(
	'the user presses on the "Add Credit or Debit Card" option',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native account add-card steps');
		await account(this).pressAddCreditOrDebitCard();
	},
);

Then(
	'the "Add New Card" modal is visible within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, 'Native account add-card steps');
		await checkout(this).waitForAddCreditCardModalToRender(timeoutMs);
	},
);

Given(
	'the native account Add New Card modal is open',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native account add-card steps');
		await openNativeAccountAddCardModal(this);
	},
);

Then(
	'the new card appears in the "Payment Methods" list within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, 'Native account add-card steps');
		await checkout(this).verifyNewCardAppearsInSavedCardsList(timeoutMs);
	},
);
