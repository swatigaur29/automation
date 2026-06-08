/**
 * @see {@link features/web/marketing/promo-code-page.feature}
 */

import { Given, Then, When } from '@cucumber/cucumber';
import type { PromoCodePage } from '#pages/marketing/promo-code.page';
import type { World } from '#support/world';

function getPromoCodePage(world: World): PromoCodePage {
	return world.getPage('web', 'promoCode');
}

Given(
	'the user visits the promo-code page',
	{ timeout: 60_000 },
	async function (this: World): Promise<void> {
		await getPromoCodePage(this).visit();
	},
);

Given(
	'the user sees promo-code coupon content',
	async function (this: World): Promise<void> {
		await getPromoCodePage(this).seePromoCodeCouponContent();
	},
);

Given(
	'the user sees promo-code page content',
	async function (this: World): Promise<void> {
		await getPromoCodePage(this).seePromoCodePageContent();
	},
);

Given('no active promo-code offers exist', function (): never {
	throw new Error(
		'Blocked: promo-code empty-state coverage needs a deterministic promo-offer fixture or product hook before it can run.',
	);
});

Given(
	'the user uses a mobile web viewport for the promo-code page',
	function (this: World): void {
		getPromoCodePage(this).assertMobileWebViewport();
	},
);

When('the user opens a coupon', async function (this: World): Promise<void> {
	await getPromoCodePage(this).openCoupon();
});

When(
	'the user follows the app download call to action',
	async function (this: World): Promise<void> {
		await getPromoCodePage(this).followAppDownloadCallToAction();
	},
);

Then(
	'the user sees promo-code page heading',
	async function (this: World): Promise<void> {
		await getPromoCodePage(this).seePromoCodePageHeading();
	},
);

Then(
	'the user sees coupon content',
	async function (this: World): Promise<void> {
		await getPromoCodePage(this).seeCouponContent();
	},
);

Then(
	'the user sees offer terms summary',
	async function (this: World): Promise<void> {
		await getPromoCodePage(this).seeOfferTermsSummary();
	},
);

Then(
	'the user sees app download call to action',
	async function (this: World): Promise<void> {
		await getPromoCodePage(this).seeAppDownloadCallToAction();
	},
);

Then(
	'the user sees coupon detail content',
	async function (this: World): Promise<void> {
		await getPromoCodePage(this).seeCouponDetailContent();
	},
);

Then('the user sees offer terms', async function (this: World): Promise<void> {
	await getPromoCodePage(this).seeOfferTerms();
});

Then(
	'the user sees redemption guidance',
	async function (this: World): Promise<void> {
		await getPromoCodePage(this).seeRedemptionGuidance();
	},
);

Then(
	'the user reaches the app download destination',
	async function (this: World): Promise<void> {
		await getPromoCodePage(this).reachAppDownloadDestination();
	},
);

Then(
	'the user returns to the promo-code page from browser back',
	async function (this: World): Promise<void> {
		await getPromoCodePage(this).returnToPromoCodePageFromBrowserBack();
	},
);

Then(
	'the user sees empty promo-code guidance',
	async function (this: World): Promise<void> {
		await getPromoCodePage(this).seeEmptyPromoCodeGuidance();
	},
);

Then(
	'the user sees a promo-code path back to event discovery',
	async function (this: World): Promise<void> {
		await getPromoCodePage(this).seePathBackToEventDiscovery();
	},
);

Then(
	'the user sees coupon content stacked in one column',
	async function (this: World): Promise<void> {
		await getPromoCodePage(this).seeCouponContentStackedInOneColumn();
	},
);

Then(
	'the user sees app download call to action without horizontal scrolling',
	async function (this: World): Promise<void> {
		await getPromoCodePage(
			this,
		).seeAppDownloadCallToActionWithoutHorizontalScrolling();
	},
);
