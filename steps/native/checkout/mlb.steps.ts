import { Given, Then, When } from '@cucumber/cucumber';
import { RUNTIME } from '#support/config/runtime.config';
import { ensureNative } from '#support/native.utils';
import type { World } from '#support/world';
import {
	loadListingFixtures,
	selectListingFixture,
} from '#utils/listing-fixtures';

const MLB_FIXTURES_FILE = 'fixtures/mlb-ticket-listings.ndjson';
const MLB_CHECKOUT_NAVIGATION_TIMEOUT_MS = 60_000;
const MLB_ACCOUNT_INFO_SCREEN_TIMEOUT_MS = 30_000;
const DEFAULT_MLB_FIRST_NAME = 'Automation';
const DEFAULT_MLB_LAST_NAME = 'QA';

Given(
	/^the native user opens checkout for an (MLB TM|MLB TDC) ticket$/,
	{ timeout: 180_000 },
	async function (this: World, ticketType: string): Promise<void> {
		ensureNative.call(this, 'Native MLB checkout steps');
		await openNativeMlbCheckout.call(this, ticketType);
	},
);

Then(
	'the native user sees the MLB data disclosure within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, 'Native MLB checkout steps');
		await this.getPage(this.platform, 'checkout').waitForMlbDisclosureSection(
			timeoutMs,
		);
	},
);

Then(
	'the native user sees the MLB data disclosure mentioning {string}',
	async function (this: World, teamName: string): Promise<void> {
		ensureNative.call(this, 'Native MLB checkout steps');
		await this.getPage(
			this.platform,
			'checkout',
		).verifyMlbDisclosureContainsText(teamName);
	},
);

Then(
	'the native user sees the MLB Privacy Policy link',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native MLB checkout steps');
		await this.getPage(this.platform, 'checkout').verifyMlbWebpageLink();
	},
);

Then(
	'the native user sees the MLB opt-in checkbox unchecked and enabled',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native MLB checkout steps');
		await this.getPage(
			this.platform,
			'checkout',
		).verifyMlbOptInCheckboxUncheckedAndEnabled();
	},
);

Then(
	'the native user sees the {string} badge on checkout',
	async function (this: World, badgeText: string): Promise<void> {
		ensureNative.call(this, 'Native MLB checkout steps');
		await this.getPage(
			this.platform,
			'checkout',
		).verifyMlbMarketplaceBadgeVisible(badgeText);
	},
);

When(
	/^the native user (checks|leaves unchecked) the MLB opt-in checkbox$/,
	async function (
		this: World,
		action: 'checks' | 'leaves unchecked',
	): Promise<void> {
		ensureNative.call(this, 'Native MLB checkout steps');
		await this.getPage(this.platform, 'checkout').handleMlbOptInCheckbox(
			action,
		);
	},
);

When(
	'the native user chooses Credit Card as the payment method',
	{ timeout: 120_000 },
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native MLB checkout steps');
		await this.getPage(
			this.platform,
			'checkout',
		).prepareNativeMlbCreditCardPayment();
	},
);

When(
	'the native user submits the order',
	{ timeout: 120_000 },
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native MLB checkout steps');
		await this.getPage(this.platform, 'checkout').pressPurchaseButton();
	},
);

When(
	'the native user enters MLB Ballpark account information',
	{ timeout: 120_000 },
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native MLB checkout steps');
		const email = `qa+native-mlb+${Date.now()}@example.com`;
		await this.getPage(this.platform, 'checkout').waitForMlbAccountInfoScreen(
			MLB_ACCOUNT_INFO_SCREEN_TIMEOUT_MS,
		);
		await this.getPage(this.platform, 'checkout').enterMlbAccountInfo(
			email,
			DEFAULT_MLB_FIRST_NAME,
			DEFAULT_MLB_LAST_NAME,
			MLB_ACCOUNT_INFO_SCREEN_TIMEOUT_MS,
		);
	},
);

Then(
	'the native user sees the {string} page within {int} ms',
	async function (
		this: World,
		pageName: string,
		timeoutMs: number,
	): Promise<void> {
		ensureNative.call(this, 'Native MLB checkout steps');
		if (pageName !== 'Order Confirmation') {
			throw new Error(`Unsupported native MLB page assertion: "${pageName}"`);
		}
		await this.getPage(this.platform, 'checkout').verifyOrderConfirmationPage(
			timeoutMs,
		);
	},
);

Then(
	'the native checkout ticket summary shows the {string} badge',
	async function (this: World, badgeName: string): Promise<void> {
		ensureNative.call(this, 'Native MLB checkout steps');
		if (badgeName !== 'Verified MLB Tickets') {
			throw new Error(`Unsupported native MLB badge assertion: "${badgeName}"`);
		}
		await this.getPage(
			this.platform,
			'checkout',
		).verifyMlbVerifiedBadgeVisible();
	},
);

async function openNativeMlbCheckout(
	this: World,
	ticketType: string,
): Promise<void> {
	const fixtures = await loadListingFixtures(MLB_FIXTURES_FILE);
	const fixture = selectListingFixture(fixtures, { ticketType });
	const seoUrl = resolveFixtureUrl(fixture.seo_url);

	if (!this.adapter.goto) {
		throw new Error('Native adapter does not support URL navigation.');
	}

	await this.adapter.goto(seoUrl);
	await this.getPage(this.platform, 'listing').selectListing(
		fixture.listing_index,
		MLB_CHECKOUT_NAVIGATION_TIMEOUT_MS,
	);
	await this.getPage(this.platform, 'listingDetail').waitForPageLoad(
		MLB_CHECKOUT_NAVIGATION_TIMEOUT_MS,
	);
	await this.getPage(this.platform, 'listingDetail').navigateToCheckoutScreen();
	await this.getPage(this.platform, 'checkout').waitForPageLoad(
		MLB_CHECKOUT_NAVIGATION_TIMEOUT_MS,
	);
}

function resolveFixtureUrl(seoUrl: string | null): string {
	if (!seoUrl) {
		throw new Error(
			`MLB fixture is missing seo_url. Regenerate ${MLB_FIXTURES_FILE}.`,
		);
	}
	const domain = RUNTIME.domain?.replace(/\/$/, '');
	if (!domain) return seoUrl;

	return seoUrl.replace(/^https?:\/\/[^/]+/, domain);
}
