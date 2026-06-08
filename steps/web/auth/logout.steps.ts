/**
 * @see {@link features/web/auth/logout.feature}
 */

import { Before, Given, Then, When } from '@cucumber/cucumber';
import { navigateWithGoto } from '#drivers/ui/ui.utils';
import { createWebAuthPage } from '#pages/auth/auth.factories';
import { RUNTIME } from '#support/config/runtime.config';
import type { World } from '#support/world';

/** URL paths for each page_name token used in the logout Scenario Outline. */
const PAGE_PATH_MAP: Record<string, string> = {
	about_company_page: '/about',
	company_blog_page: '/blog',
	company_careers_page: '/careers',
	company_press_page: '/press',
	company_promo_codes_page: '/promo-codes',
	company_support_page: '/support',
	company_why_myapp_page: '/why-myapp',
	home_page: '/',
	listing_detail_page: '/performers/nfl-football',
	listing_page: '/performers/nfl-football',
	mobile_delivery_order_confirmation_page: '/account/my-tickets',
	mobile_transfer_order_confirmation_page: '/account/my-tickets',
	performer_category_page: '/performers/nfl-football',
	performer_schedule_page: '/performers/dallas-cowboys',
	policies_myapp_guarantee_page: '/guarantee',
	policies_price_guarantee_page: '/price-guarantee',
	policies_registered_brokers_page: '/registered-brokers',
	policies_share_codes_page: '/share-codes',
};

const DEFAULT_AUTH_EMAIL = 'qa+21020721@example.com';
const DEFAULT_AUTH_PHONE_NUMBER = '(747) 349-4115';

Before({ tags: '@logout' }, async function (this: World): Promise<void> {
	if (!this.adapter) {
		await this.init();
	}
	this.setPage('web', 'auth', createWebAuthPage(this.adapter));
});

// ---------------------------------------------------------------------------
// Background
// ---------------------------------------------------------------------------

Given(
	'an existing user logs in',
	{ timeout: 60_000 },
	async function (this: World) {
		const domain = RUNTIME.domain;
		if (!domain) throw new Error('RUNTIME.domain is not configured');
		await this.getPage(this.platform, 'auth').loginWithExistingUser(
			DEFAULT_AUTH_EMAIL,
			DEFAULT_AUTH_PHONE_NUMBER,
			domain,
		);
	},
);

// ---------------------------------------------------------------------------
// Navigation
// ---------------------------------------------------------------------------

Given(
	/^the logout user is on the (?!checkout page$)(?!home page$)(\w+) page$/,
	async function (this: World, pageName: string) {
		const domain = RUNTIME.domain;
		if (!domain) throw new Error('RUNTIME.domain is not configured');

		const path = PAGE_PATH_MAP[pageName];
		if (!path) {
			throw new Error(
				`Unknown page_name: "${pageName}". Add it to PAGE_PATH_MAP in logout.steps.ts.`,
			);
		}
		await navigateWithGoto(this.adapter, `${domain}${path}`);
	},
);

When(
	'the user opens the {string} route',
	async function (this: World, path: string) {
		const domain = RUNTIME.domain ?? '';
		await this.getPage(this.platform, 'auth').navigateToRoute(path, domain);
	},
);

// ---------------------------------------------------------------------------
// Account menu visibility
// ---------------------------------------------------------------------------

Given(
	'the "Account" menu is visible within {int} ms',
	async function (this: World, timeoutMs: number) {
		await this.getPage(this.platform, 'auth').waitForAccountMenu(timeoutMs);
	},
);

Then(
	'the "Account" menu isn\'t visible within {int} ms',
	async function (this: World, timeoutMs: number) {
		await this.getPage(this.platform, 'auth').waitForAccountMenuHidden(
			timeoutMs,
		);
	},
);

// ---------------------------------------------------------------------------
// Log out
// ---------------------------------------------------------------------------

When(
	'the user chooses the "Log out" option in the {word}',
	{ timeout: 60_000 },
	async function (this: World, logoutLocation: string) {
		if (
			logoutLocation !== 'account_menu' &&
			logoutLocation !== 'order_confirm_page'
		) {
			throw new Error(
				`Unknown logout location: "${logoutLocation}". Expected "account_menu" or "order_confirm_page".`,
			);
		}
		if (logoutLocation !== 'order_confirm_page') {
			await this.getPage(this.platform, 'auth').openAccountMenu();
		}
		await this.getPage(this.platform, 'auth').clickLogOut(logoutLocation);
	},
);

Given('the user logs out from a the app account', async function (this: World) {
	await this.getPage(this.platform, 'auth').logout();
});

// ---------------------------------------------------------------------------
// Post-logout assertions
// ---------------------------------------------------------------------------

Then(
	'the user sees the "Home" page within {int} ms',
	async function (this: World, timeoutMs: number) {
		await this.getPage(this.platform, 'auth').waitForHomePage(timeoutMs);
	},
);

Then(
	'the "Log in" button is visible in the header within {int} ms',
	async function (this: World, timeoutMs: number) {
		await this.getPage(this.platform, 'auth').waitForLogInButton(timeoutMs);
	},
);
