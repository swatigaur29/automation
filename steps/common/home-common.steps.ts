/**
 * Shared home steps for web features (discover, search, etc.).
 *
 * @see {@link features/web/discover/metro-selection.feature}
 * @see {@link features/web/search/search-navigation.feature}
 */

import { Given } from '@cucumber/cucumber';
import {
	type ActionResult,
	HOME_VISIT_STEP_TIMEOUT_MS,
} from '#pages/home/home.page';
import type { World } from '#support/world';

function assertSuccess(result: ActionResult): void {
	if (!result.success) throw new Error(result.error ?? 'Action failed');
}

Given(
	'the user is on the home page',
	{ timeout: HOME_VISIT_STEP_TIMEOUT_MS },
	async function (this: World): Promise<void> {
		const result = await this.getPage(this.platform, 'home').visit();
		assertSuccess(result);
	},
);
