import { strict as assert } from 'node:assert';
import { Given, Then, When } from '@cucumber/cucumber';
import type { World } from '#support/world';

function picksPage(world: World) {
	return world.getPage('web', 'marketing');
}

Given(
	'the user visits {string}',
	async function (this: World, route: string): Promise<void> {
		await picksPage(this).visit(route);
	},
);

Given('the user sees Picks page content', async function (this: World) {
	const page = picksPage(this);

	await page.verifyHeadingVisible();
	await page.verifyHeroContentVisible();
	await page.verifyRecommendedPickCardsVisible();
	await page.verifyReviewsContentVisible();
	await page.verifyFaqContentVisible();
});

Then('the user sees Picks page heading', async function (this: World) {
	await picksPage(this).verifyHeadingVisible();
});

Then('the user sees Picks hero content', async function (this: World) {
	await picksPage(this).verifyHeroContentVisible();
});

Then('the user sees recommended pick cards', async function (this: World) {
	await picksPage(this).verifyRecommendedPickCardsVisible();
});

Then('the user sees reviews content', async function (this: World) {
	await picksPage(this).verifyReviewsContentVisible();
});

Then('the user sees FAQ content', async function (this: World) {
	await picksPage(this).verifyFaqContentVisible();
});

When('the user opens a pick card', async function (this: World) {
	await picksPage(this).openFirstPickCard();
});

Then(
	'the user reaches the pick card destination',
	async function (this: World) {
		await picksPage(this).verifyPickCardDestination();
	},
);

Then('the user sees event or performer context', async function (this: World) {
	await picksPage(this).verifyDestinationShowsEventOrPerformerContext();
});

When(
	'the user follows the sign-up call to action',
	async function (this: World) {
		await picksPage(this).followSignUpCallToAction();
	},
);

Then('the user reaches the sign-up destination', async function (this: World) {
	await picksPage(this).verifySignUpDestination();
});

Then(
	'the user returns to the Picks page from browser back',
	async function (this: World) {
		await picksPage(this).returnToPicksPageFromBrowserBack();
	},
);

When('the user opens an FAQ item', async function (this: World) {
	await picksPage(this).openFirstFaqItem();
});

Then('the user sees FAQ answer content', async function (this: World) {
	await picksPage(this).verifyFaqAnswerVisible();
});

Then('the user remains on the Picks page route', async function (this: World) {
	await picksPage(this).verifyRemainsOnPicksPage();
});

Given('Picks content is unavailable', async function (this: World) {
	const setOffline = this.adapter.setOffline?.bind(this.adapter);
	assert.ok(
		setOffline,
		'Picks unavailable-content coverage requires a web adapter that can simulate offline network state.',
	);
	await setOffline(true);
});

Then('the user sees unavailable Picks guidance', async function (this: World) {
	await picksPage(this).verifyUnavailableGuidanceVisible();
});

Then(
	'the user sees a path back to event discovery',
	async function (this: World) {
		try {
			await picksPage(this).verifyDiscoveryPathVisible();
		} finally {
			await this.adapter.setOffline?.(false);
		}
	},
);

Given('the user uses a mobile web viewport', function (this: World) {
	picksPage(this).assertMobileWebViewport();
});

Then(
	'the user sees pick cards stacked in one column',
	async function (this: World) {
		await picksPage(this).verifyPickCardsSingleColumn();
	},
);

Then(
	'the user sees sign-up call to action without horizontal scrolling',
	async function (this: World) {
		await picksPage(this).verifySignUpCtaWithoutHorizontalScrolling();
	},
);
