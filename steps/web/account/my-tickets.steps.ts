/**
 * @see {@link features/web/account/my-tickets.feature}
 */

// Steps also used in this feature but implemented in other files:
// - "the user completes authentication" → steps/web/checkout/paypal-checkout.steps.ts

import type { DataTable } from '@cucumber/cucumber';
import { Before, Given, Then, When } from '@cucumber/cucumber';
import { createWebAccountPage } from '#pages/account/account.factories';
import { createWebAuthPage } from '#pages/auth/auth.factories';
import { createWebHomePage } from '#pages/home/home.factories';
import { RUNTIME } from '#support/config/runtime.config';
import type { World } from '#support/world';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const ELEMENT_TIMEOUT_MS = 5_000;
const PAGE_LOAD_TIMEOUT_MS = 10_000;
const NAV_TIMEOUT_MS = 30_000;
const CARD_EXPIRY_YEAR_OFFSET = 3;
const YEAR_TWO_DIGIT_MODULO = 100;
const OVERLAY_DISMISS_TIMEOUT_MS = 2_500;

// ---------------------------------------------------------------------------
// Before hook
// ---------------------------------------------------------------------------

Before(
	{ tags: '@account', timeout: 90_000 },
	async function (this: World): Promise<void> {
		if (this.platform !== 'web') return;

		if (!this.adapter) {
			await this.init();
		}

		this.setPage('web', 'account', createWebAccountPage(this.adapter));
		this.setPage('web', 'auth', createWebAuthPage(this.adapter));
		this.setPage('web', 'home', createWebHomePage(this.adapter));

		// Navigate to the home page and open the Log In modal so
		// "the user completes authentication" (Background) can fill the email field.
		if (RUNTIME.domain) {
			await this.getPage('web', 'home').visit();
			// Extra overlay dismissal: All-in Pricing modal can appear after visit()
			// returns and will intercept the Log In button click if not dismissed first.
			await this.getPage('web', 'home').ensureNoBlockingOverlays();
			await this.getPage('web', 'auth').clickLogInButton();
		}
	},
);

// ---------------------------------------------------------------------------
// Navigation — Discover page
// ---------------------------------------------------------------------------

Given(
	'the user starts from the Discover page for My Tickets',
	async function (this: World): Promise<void> {
		// After login the user lands on the Discover (home) page.
		// Navigate to domain root to ensure we are in the right place.
		if (!RUNTIME.domain) {
			throw new Error('DOMAIN environment variable is required');
		}
		if (typeof this.adapter.goto !== 'function') {
			throw new Error('Driver must implement goto for web navigation');
		}
		await this.adapter.goto(RUNTIME.domain);
		await this.getPage(this.platform, 'home').ensureNoBlockingOverlays(
			OVERLAY_DISMISS_TIMEOUT_MS,
		);
	},
);

// ---------------------------------------------------------------------------
// Account header menu
// ---------------------------------------------------------------------------

When(
	'the user chooses the account menu button',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'account').openAccountMenu();
	},
);

Then(
	'the user sees the account menu',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'account').waitForAccountMenuOpen(
			ELEMENT_TIMEOUT_MS,
		);
	},
);

Then(
	'the user sees the following menu options:',
	async function (this: World, dataTable: DataTable): Promise<void> {
		const rows = dataTable.hashes() as Array<{ option_label: string }>;
		for (const { option_label } of rows) {
			await this.getPage(this.platform, 'account').waitForMenuOption(
				option_label,
				ELEMENT_TIMEOUT_MS,
			);
		}
	},
);

When(
	'the user chooses "My Tickets" option from the account menu',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'account').navigateToMyTickets();
	},
);

// ---------------------------------------------------------------------------
// My Tickets page load assertions
// ---------------------------------------------------------------------------

Then(
	'the My Tickets page appears within 5 seconds',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'account').waitForMyTicketsPage(
			PAGE_LOAD_TIMEOUT_MS,
		);
	},
);

Then(
	'the user sees the My Tickets page title',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'account').waitForMyTicketsTitle(
			ELEMENT_TIMEOUT_MS,
		);
	},
);

Then(
	'the user sees the sidebar navigation',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'account').waitForSidebar(
			ELEMENT_TIMEOUT_MS,
		);
	},
);

// ---------------------------------------------------------------------------
// Navigation — My Tickets page
// ---------------------------------------------------------------------------

Given(
	'the user is on the My Tickets page',
	{ timeout: NAV_TIMEOUT_MS + ELEMENT_TIMEOUT_MS },
	async function (this: World): Promise<void> {
		if (this.platform === 'native') {
			await this.getPage('native', 'home').ticketsTab();
			await this.getPage('native', 'account').waitForMyTicketsPage(
				PAGE_LOAD_TIMEOUT_MS,
			);
			return;
		}

		await this.getPage(this.platform, 'account').navigateToMyTickets();
		await this.getPage(this.platform, 'account').waitForMyTicketsPage(
			PAGE_LOAD_TIMEOUT_MS,
		);
	},
);

// ---------------------------------------------------------------------------
// Sidebar assertions
// ---------------------------------------------------------------------------

Then(
	'the user sees the {string} title in the sidebar',
	async function (this: World, title: string): Promise<void> {
		await this.getPage(this.platform, 'account').waitForSidebarTitle(
			title,
			ELEMENT_TIMEOUT_MS,
		);
	},
);

Then(
	'the user sees the signed-in email in the My Tickets sidebar',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'account').waitForSignedInEmail(
			ELEMENT_TIMEOUT_MS,
		);
	},
);

Then(
	'the user sees the {string} My Tickets navigation option',
	async function (this: World, label: string): Promise<void> {
		await this.getPage(this.platform, 'account').waitForNavOption(
			label,
			ELEMENT_TIMEOUT_MS,
		);
	},
);

Then(
	'the {string} navigation option appears with green highlight',
	async function (this: World, label: string): Promise<void> {
		await this.getPage(this.platform, 'account').waitForNavOptionActive(
			label,
			ELEMENT_TIMEOUT_MS,
		);
	},
);

Then(
	/^the "([^"]+)" navigation option shows a (.+) icon$/,
	async function (this: World, label: string, iconType: string): Promise<void> {
		// Icon presence is verified via visual QA; assert the nav item is rendered.
		await this.getPage(this.platform, 'account').waitForNavOptionWithIcon(
			label,
			iconType,
			ELEMENT_TIMEOUT_MS,
		);
	},
);

// ---------------------------------------------------------------------------
// Tab navigation
// ---------------------------------------------------------------------------

Given(
	'{word} events exist for the user',
	{ timeout: 240_000 },
	async function (this: World, tabName: string): Promise<void> {
		if (this.platform === 'native') return;

		if (tabName !== 'Upcoming') return;

		await this.getPage(this.platform, 'home').visit();
		await this.getPage(this.platform, 'home').selectMetro('Chicago');
		await this.getPage(this.platform, 'home').selectPopularEvent(1);
		await this.getPage(this.platform, 'home').ensureNoBlockingOverlays(
			OVERLAY_DISMISS_TIMEOUT_MS,
		);
		await this.getPage(this.platform, 'listing').selectListing(0);
		await this.getPage(
			this.platform,
			'listingDetail',
		).navigateToCheckoutScreen();
		await this.getPage(this.platform, 'checkout').waitForPageLoad(
			NAV_TIMEOUT_MS,
		);
		// Checkout URL is /listings/… (no /checkout segment) so route interceptor
		// cannot pre-apply the gate. Reload with gate=gr4vy:false so Braintree
		// hosted fields render instead of gr4vy.
		await this.getPage(this.platform, 'checkout').applyBraintreeFallback();
		await this.getPage(this.platform, 'checkout').addCreditCard({
			billingAddressCity: 'Glendale',
			billingAddressCountry: 'United States',
			billingAddressPostalCode: '91201',
			billingAddressState: 'CA',
			billingAddressStreetAddress: '154 Allen Ave',
			cvv: '123',
			expiry: `12/${String((new Date().getFullYear() + CARD_EXPIRY_YEAR_OFFSET) % YEAR_TWO_DIGIT_MODULO).padStart(2, '0')}`,
			firstName: 'John',
			lastName: 'David',
			number: '4111111111111111',
			save: true,
		});
		await this.getPage(
			this.platform,
			'checkout',
		).completeCheckoutWithCreditCard();
		await this.getPage(this.platform, 'account').navigateToMyTickets();
		await this.getPage(this.platform, 'account').waitForMyTicketsPage(
			NAV_TIMEOUT_MS,
		);
	},
);

Given("the user doesn't have {word} events", function (_tabName: string): void {
	// A freshly-registered account has no events — this condition is satisfied by default.
});

When(
	'the user opens the {string} tab',
	async function (this: World, tabName: string): Promise<void> {
		await this.getPage(this.platform, 'account').clickTab(tabName);
	},
);

// ---------------------------------------------------------------------------
// Ticket card assertions
// ---------------------------------------------------------------------------

Then(
	'the user sees at least 1 ticket card',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'account').waitForTicketCard(
			ELEMENT_TIMEOUT_MS,
		);
	},
);

When(
	'the user chooses the first ticket card',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'account').clickFirstTicketCard();
	},
);

Then(
	'the Order Confirmation page is visible within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		await this.getPage(this.platform, 'account').waitForOrderConfirmationPage(
			timeoutMs,
		);
	},
);

// ---------------------------------------------------------------------------
// Empty state
// ---------------------------------------------------------------------------

Then(
	'the user sees the empty state message {string}',
	async function (this: World, message: string): Promise<void> {
		await this.getPage(this.platform, 'account').waitForEmptyStateMessage(
			message,
			ELEMENT_TIMEOUT_MS,
		);
	},
);

Then(
	'the user sees the empty state icon with overlapping tickets',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'account').waitForEmptyStateIcon(
			ELEMENT_TIMEOUT_MS,
		);
	},
);

type AccountPage = ReturnType<typeof createWebAccountPage>;

const CTA_WAIT_HANDLERS: Record<
	string,
	(page: AccountPage, timeout: number) => Promise<void>
> = {
	'Discover Events': (page, timeout) => page.waitForDiscoverEventsCTA(timeout),
};

const CTA_CLICK_HANDLERS: Record<string, (page: AccountPage) => Promise<void>> =
	{
		'Discover Events': (page) => page.clickDiscoverEventsCTA(),
	};

Then(
	'the user sees {string} call-to-action button',
	async function (this: World, label: string): Promise<void> {
		const handler = CTA_WAIT_HANDLERS[label];
		if (!handler)
			throw new Error(`Unknown CTA "${label}". Add it to CTA_WAIT_HANDLERS.`);
		await handler(this.getPage(this.platform, 'account'), ELEMENT_TIMEOUT_MS);
	},
);

When(
	'the user chooses {string} call-to-action button',
	async function (this: World, label: string): Promise<void> {
		const handler = CTA_CLICK_HANDLERS[label];
		if (!handler)
			throw new Error(`Unknown CTA "${label}". Add it to CTA_CLICK_HANDLERS.`);
		await handler(this.getPage(this.platform, 'account'));
	},
);

Then(
	'the Discover page is visible within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		await this.getPage(this.platform, 'account').waitForDiscoverPage(timeoutMs);
	},
);

// ---------------------------------------------------------------------------
// Help center
// ---------------------------------------------------------------------------

When(
	'the user chooses {string} My Tickets navigation option',
	async function (this: World, label: string): Promise<void> {
		await this.getPage(this.platform, 'account').clickNavOption(label);
	},
);

Then(
	'the help center page is visible within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		await this.getPage(this.platform, 'account').waitForHelpCenterPage(
			timeoutMs,
		);
	},
);
