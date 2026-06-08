import { Given, Then, When } from '@cucumber/cucumber';
import type { World } from '#support/world';

const AUTHENTICATION_TIMEOUT_MS = 30_000;

Given("the user hasn't signed in", async function (this: World): Promise<void> {
	await this.getPage('web', 'purchase').clearSession();
});

When(
	'the user opens a valid buy route',
	{ timeout: 120_000 },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'purchase').openValidBuyRoute();
	},
);

When(
	'the user opens a mobile transfer buy route',
	{ timeout: 120_000 },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'purchase').openMobileTransferBuyRoute();
	},
);

When(
	'the user opens a mail delivery buy route',
	{ timeout: 120_000 },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'purchase').openMailDeliveryBuyRoute();
	},
);

When(
	'the user opens an MLB buy route',
	{ timeout: 120_000 },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'purchase').openMlbBuyRoute();
	},
);

When(
	'the user opens an invalid buy route',
	{ timeout: 120_000 },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'purchase').openInvalidBuyRoute();
	},
);

When(
	'the user completes purchase handoff authentication',
	async function (this: World) {
		await this.getPage('web', 'auth').loginAsNewUser('qa@example.com');
	},
);

Then(
	'the purchase handoff page appears within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		await this.getPage('web', 'purchase').waitForHandoffPage(timeoutMs);
	},
);

Then(
	'the Log In page appears within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		await this.getPage('web', 'purchase').waitForLoginPage(timeoutMs);
	},
);

Then(
	'the user sees the selected event summary',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'purchase').verifySelectedEventSummary();
	},
);

Then(
	'the user sees the selected ticket summary',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'purchase').verifySelectedTicketSummary();
	},
);

Then(
	'the checkout page shows the selected event summary',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'purchase').verifyCheckoutSelectedEventSummary();
	},
);

Then(
	'the checkout page shows the selected mobile transfer ticket',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'purchase').verifyCheckoutSelectedTicket(
			'mobile transfer ticket',
		);
	},
);

Then(
	'the checkout page shows the selected mail delivery ticket',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'purchase').verifyCheckoutSelectedTicket(
			'mail delivery ticket',
		);
	},
);

Then(
	'the user sees checkout protected copy',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'purchase').verifyCheckoutProtectedCopy();
	},
);

Then(
	'the user sees a way to continue after authentication',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'purchase').verifyAuthenticationContinuation();
	},
);

Then(
	'the user sees contact information handoff copy',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'purchase').verifyContactHandoffCopy();
	},
);

Then(
	'the user sees delivery address handoff copy',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'purchase').verifyDeliveryAddressHandoffCopy();
	},
);

Then(
	'the user sees the {string} input field',
	async function (this: World, label: string): Promise<void> {
		await this.getPage('web', 'purchase').verifyInputField(label);
	},
);

Then(
	'the purchase handoff shows the {string} button',
	async function (this: World, label: string): Promise<void> {
		await this.getPage('web', 'purchase').verifyButton(label);
	},
);

Then(
	'the user sees the street address, city, state, and ZIP code input fields',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'purchase').verifyAddressFields();
	},
);

When(
	'the user enters valid contact handoff details',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'purchase').enterValidContactHandoffDetails();
	},
);

When(
	'the user enters valid delivery address handoff details',
	async function (this: World): Promise<void> {
		await this.getPage(
			'web',
			'purchase',
		).enterValidDeliveryAddressHandoffDetails();
	},
);

When(
	'the user enters valid MLB account handoff details',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'purchase').enterValidMlbAccountHandoffDetails();
	},
);

When(
	'the user submits the purchase handoff',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'purchase').submitHandoff();
	},
);

Then(
	'the user sees the MLB Account Information screen',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'purchase').verifyMlbAccountInfoScreen();
	},
);

Then(
	'the user sees the MLB Ballpark account note',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'purchase').verifyMlbBallparkNote();
	},
);

Then(
	'the checkout page shows the Verified MLB Tickets badge',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'purchase').verifyMlbVerifiedBadge();
	},
);

Then(
	'the user sees secure purchase loading copy within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		await this.getPage('web', 'purchase').verifySecurePurchaseLoadingCopy(
			timeoutMs,
		);
	},
);

Then(
	'the user sees the unavailable listing message within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		await this.getPage('web', 'purchase').verifyUnavailableListingMessage(
			timeoutMs,
		);
	},
);

Then(
	'the user sees a link back to Discover events within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		await this.getPage('web', 'purchase').verifyDiscoverEventsLink(timeoutMs);
	},
);

Then(
	'the user sees related event recommendations within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		await this.getPage('web', 'purchase').verifyRelatedEventRecommendations(
			timeoutMs,
		);
	},
);

Then(
	'the purchase checkout page appears within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		await this.getPage('web', 'purchase').waitForCheckoutPage(timeoutMs);
	},
);

Then(
	'the user is authenticated within the purchase flow',
	{ timeout: AUTHENTICATION_TIMEOUT_MS },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'auth').verifyLoggedIn(AUTHENTICATION_TIMEOUT_MS);
	},
);
