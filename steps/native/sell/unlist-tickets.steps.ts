import { Then } from '@cucumber/cucumber';
import { ensureNative } from '#support/native.utils';
import type { World } from '#support/world';

const SELL_PAGE_WAIT_MS = 20_000;

Then(
	'the native user sees the sell feed screen',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native unlist-tickets steps');
		await this.getPage('native', 'sell').waitForSellFeedScreen(
			SELL_PAGE_WAIT_MS,
		);
	},
);

Then(
	'the native user sees the resale dashboard navigation scaffolding',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native unlist-tickets steps');
		await this.getPage('native', 'sell').waitForResaleDashboardScaffolding(
			SELL_PAGE_WAIT_MS,
		);
	},
);
