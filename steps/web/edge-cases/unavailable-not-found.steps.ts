import { Before, Given, Then, When } from '@cucumber/cucumber';
import { createWebEdgeCasesPage } from '#pages/edge-cases/edge-cases.factories';
import type { ActionResult } from '#pages/edge-cases/edge-cases.page';
import { createWebHomePage } from '#pages/home/home.factories';
import {
	HOME_VISIT_STEP_TIMEOUT_MS,
	type ActionResult as HomeActionResult,
} from '#pages/home/home.page';
import type { World } from '#support/world';

const STEP_TIMEOUT_MS = 60_000;
const UNKNOWN_ROUTE_PATH = `/qa-unknown-web-route-${Date.now()}`;

function assertSuccess(result: ActionResult | HomeActionResult): void {
	if (!result.success) throw new Error(result.error ?? 'Action failed');
}

Before({ tags: '@edge' }, async function (this: World): Promise<void> {
	if (!this.adapter) await this.init();
	this.setPage('web', 'edgeCases', createWebEdgeCasesPage(this.adapter));
	this.setPage('web', 'home', createWebHomePage(this.adapter));
});

Given(
	'the user opens the the app website',
	{ timeout: HOME_VISIT_STEP_TIMEOUT_MS },
	async function (this: World): Promise<void> {
		const homePage = this.getPage('web', 'home');
		assertSuccess(await homePage.visit());
		await homePage.dismissBlockingModalIfPresent();
	},
);

When(
	'the user opens the unavailable page',
	{ timeout: STEP_TIMEOUT_MS },
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'edgeCases').navigateToUnavailablePage(),
		);
	},
);

When(
	'the user opens the mobile web unavailable page',
	{ timeout: STEP_TIMEOUT_MS },
	async function (this: World): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'edgeCases').navigateToUnavailablePage(),
		);
	},
);

When(
	'the user opens an unknown web route',
	{ timeout: STEP_TIMEOUT_MS },
	async function (this: World): Promise<void> {
		const edgeCasesPage = this.getPage('web', 'edgeCases');
		this.lastHttpResponse =
			await edgeCasesPage.requestRoute(UNKNOWN_ROUTE_PATH);
		assertSuccess(
			await edgeCasesPage.navigateToUnknownRoute(UNKNOWN_ROUTE_PATH),
		);
	},
);

When(
	'the user opens an unknown mobile web route',
	{ timeout: STEP_TIMEOUT_MS },
	async function (this: World): Promise<void> {
		const edgeCasesPage = this.getPage('web', 'edgeCases');
		this.lastHttpResponse =
			await edgeCasesPage.requestRoute(UNKNOWN_ROUTE_PATH);
		assertSuccess(
			await edgeCasesPage.navigateToUnknownRoute(UNKNOWN_ROUTE_PATH),
		);
	},
);

Then(
	'the unavailable page appears within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'edgeCases').verifyUnavailablePage(timeoutMs),
		);
	},
);

Then(
	'the not found page appears within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'edgeCases').verifyNotFoundPage(timeoutMs),
		);
	},
);

Then('the user sees unavailable page heading', async function (this: World) {
	assertSuccess(
		await this.getPage('web', 'edgeCases').verifyUnavailableHeading(),
	);
});

Then(
	'the user sees the unavailable page heading',
	async function (this: World) {
		assertSuccess(
			await this.getPage('web', 'edgeCases').verifyUnavailableHeading(),
		);
	},
);

Then(
	'the user sees unavailable page recovery copy',
	async function (this: World) {
		assertSuccess(
			await this.getPage('web', 'edgeCases').verifyUnavailableRecoveryCopy(),
		);
	},
);

Then(
	'the user sees the unavailable page recovery copy',
	async function (this: World) {
		assertSuccess(
			await this.getPage('web', 'edgeCases').verifyUnavailableRecoveryCopy(),
		);
	},
);

Then('the user sees not found page heading', async function (this: World) {
	assertSuccess(await this.getPage('web', 'edgeCases').verifyNotFoundHeading());
});

Then('the user sees the not found page heading', async function (this: World) {
	assertSuccess(await this.getPage('web', 'edgeCases').verifyNotFoundHeading());
});

Then(
	'the user sees a link back to Discover events',
	async function (this: World) {
		assertSuccess(await this.getPage('web', 'edgeCases').verifyDiscoverLink());
	},
);

When('the user chooses the Discover events link', async function (this: World) {
	assertSuccess(await this.getPage('web', 'edgeCases').pressDiscoverLink());
});

Then(
	'the home page appears within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'edgeCases').verifyHomePage(timeoutMs),
		);
	},
);

Then('the user sees the Discover event feed', async function (this: World) {
	assertSuccess(
		await this.getPage('web', 'edgeCases').verifyDiscoverEventFeed(),
	);
});

When('the user views the page source', function (this: World) {
	assertSuccess(this.getPage('web', 'edgeCases').verifyPageSourceReady());
});

Then('the user sees the robots meta tag', async function (this: World) {
	assertSuccess(await this.getPage('web', 'edgeCases').verifyRobotsMetaTag());
});

Then(
	'the robots meta tag content includes {string}',
	async function (this: World, expectedContent: string): Promise<void> {
		assertSuccess(
			await this.getPage('web', 'edgeCases').verifyRobotsMetaTagIncludes(
				expectedContent,
			),
		);
	},
);

Then("the canonical link tag isn't present", async function (this: World) {
	assertSuccess(
		await this.getPage('web', 'edgeCases').verifyCanonicalLinkAbsent(),
	);
});

Then('the user sees the title tag', async function (this: World) {
	assertSuccess(await this.getPage('web', 'edgeCases').verifyTitleTag());
});

Then('the title tag includes text content', async function (this: World) {
	assertSuccess(await this.getPage('web', 'edgeCases').verifyTitleTagHasText());
});

Then("the title tag text isn't empty", async function (this: World) {
	assertSuccess(await this.getPage('web', 'edgeCases').verifyTitleTagHasText());
});

Then('the user sees mobile web navigation', async function (this: World) {
	assertSuccess(
		await this.getPage('web', 'edgeCases').verifyMobileNavigation(),
	);
});

Then('the user sees the mobile web navigation', async function (this: World) {
	assertSuccess(
		await this.getPage('web', 'edgeCases').verifyMobileNavigation(),
	);
});
