import { Given, Then, When } from '@cucumber/cucumber';
import { ensureNative } from '#support/native.utils';
import type { World } from '#support/world';

const SELL_PAGE_WAIT_MS = 20_000;

Given(
	'the native user is on the mobile app',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native list-tickets steps');
		await this.getPage('native', 'home').buyTab();
	},
);

Given(
	'the native user opens the sell tab',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native list-tickets steps');
		await this.getPage('native', 'home').sellTab();
		await this.getPage('native', 'sell').waitForSellScreen(SELL_PAGE_WAIT_MS);
	},
);

Given(
	'the native user starts a new listing flow',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native list-tickets steps');
		await this.getPage('native', 'home').sellTab();
		await this.getPage('native', 'sell').pressAddTickets();
		await this.getPage('native', 'sell').chooseFirstEligibleTicket();
		await this.getPage('native', 'sell').waitForListTicketsScreen(
			SELL_PAGE_WAIT_MS,
		);
	},
);

When(
	'the native user presses the Add Tickets button',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native list-tickets steps');
		await this.getPage('native', 'sell').pressAddTickets();
	},
);

Then(
	'the native user sees the Add Tickets entry point',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native list-tickets steps');
		await this.getPage('native', 'sell').waitForAddTicketsButton(
			SELL_PAGE_WAIT_MS,
		);
	},
);

Then(
	'the native user sees the Eligible Tickets sheet',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native list-tickets steps');
		await this.getPage('native', 'sell').waitForEligibleTicketsSheet(
			SELL_PAGE_WAIT_MS,
		);
	},
);

Then(
	'the native user sees the list tickets screen scaffolding',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native list-tickets steps');
		await this.getPage('native', 'sell').waitForListTicketsScreen(
			SELL_PAGE_WAIT_MS,
		);
	},
);
