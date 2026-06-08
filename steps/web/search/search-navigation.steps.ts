/**
 * @see {@link features/web/search/search-navigation.feature}
 * @see {@link steps/common/home-common.steps.ts} — `Given the user is on the home page`
 */

import { Before, Then } from '@cucumber/cucumber';
import { createWebHomePage } from '#pages/home/home.factories';
import { createWebSearchPage } from '#pages/search/search.factories';
import type { World } from '#support/world';

Before(async function (this: World): Promise<void> {
	// Ensure adapter is initialized
	if (!this.adapter) {
		await this.init();
	}
	// Pages are set up here; adapter is guaranteed to be initialized
	this.setPage('web', 'home', createWebHomePage(this.adapter));
	this.setPage('web', 'search', createWebSearchPage(this.adapter));
});

Then(
	'the user sees {string} as the main heading',
	async function (this: World, expectedHeading: string): Promise<void> {
		await this.getPage(this.platform, 'search').verifyMainHeading(
			expectedHeading,
		);
	},
);
