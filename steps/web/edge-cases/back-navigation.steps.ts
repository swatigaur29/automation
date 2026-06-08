/**
 * @see {@link features/web/edge-cases/back-navigation.feature}
 */

// Steps also used in this feature but implemented in other files:
// - "the user goes back to previous page using back navigation"     → steps/web/checkout/back-navigation-checkout.steps.ts:66
// - "the user goes back to previous page using browser navigation"  → steps/web/checkout/back-navigation-checkout.steps.ts:77
// - "the user arrives on the listing details page"                  → steps/web/checkout/back-navigation-checkout.steps.ts:88
// - "the user arrives on the event page"                            → steps/web/checkout/back-navigation-checkout.steps.ts:121

import { Before, Given, Then, When } from '@cucumber/cucumber';
import { createWebEdgeCasesPage } from '#pages/edge-cases/edge-cases.factories';
import type { World } from '#support/world';

Before(async function (this: World): Promise<void> {
	if (!this.adapter) {
		await this.init();
	}
	this.setPage('web', 'edgeCases', createWebEdgeCasesPage(this.adapter));
});

Given(
	'the user opens the the app web app',
	async function (this: World): Promise<void> {
		const result = await this.getPage(this.platform, 'home').visit();
		if (!result.success) {
			throw new Error(result.error ?? 'home visit failed');
		}
	},
);

Given(
	'the user is on a performer page',
	{ timeout: 30_000 },
	async function (this: World): Promise<void> {
		const result = await this.getPage(
			'web',
			'edgeCases',
		).navigateToPerformerPage();
		if (!result.success) {
			throw new Error(result.error ?? 'performer page navigation failed');
		}
	},
);

When(
	'the user presses on the first event in the list',
	async function (this: World): Promise<void> {
		const result = await this.getPage(
			'web',
			'edgeCases',
		).pressFirstEventInList();
		if (!result.success) {
			throw new Error(result.error ?? 'first event press failed');
		}
	},
);

When(
	'the user presses on the first available listing',
	async function (this: World): Promise<void> {
		const result = await this.getPage(
			'web',
			'edgeCases',
		).pressFirstAvailableListing();
		if (!result.success) {
			throw new Error(result.error ?? 'first listing press failed');
		}
	},
);

Then(
	'the user arrives on the performer page',
	async function (this: World): Promise<void> {
		const result = await this.getPage(
			'web',
			'edgeCases',
		).verifyOnPerformerPage();
		if (!result.success) {
			throw new Error(result.error ?? 'performer page verification failed');
		}
	},
);

Then(
	"the user isn't on the homepage",
	async function (this: World): Promise<void> {
		const result = await this.getPage('web', 'edgeCases').verifyNotOnHomepage();
		if (!result.success) {
			throw new Error(result.error ?? 'homepage check failed');
		}
	},
);
