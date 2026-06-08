import { Before, Given, Then, When } from '@cucumber/cucumber';
import { createWebAuthPage } from '#pages/auth/auth.factories';
import { RUNTIME } from '#support/config/runtime.config';
import { TEST_CREDENTIALS } from '#support/config/test-credentials.config';
import type { World } from '#support/world';

const DEFAULT_AUTH_PHONE_NUMBER = '(747) 349-4115';
const ACCOUNT_MENU_TIMEOUT_MS = 10_000;
const MY_TICKETS_PATH = '/my-tickets';

function requireDomain(): string {
	if (!RUNTIME.domain)
		throw new Error('DOMAIN environment variable is required');
	return RUNTIME.domain;
}

Before(async function (this: World): Promise<void> {
	if (!this.adapter) {
		await this.init();
	}
	this.setPage('web', 'auth', createWebAuthPage(this.adapter));
});

Given(
	'the user completes web authentication',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'auth').loginWithExistingUser(
			TEST_CREDENTIALS.auth.existingEmail,
			TEST_CREDENTIALS.auth.phone || DEFAULT_AUTH_PHONE_NUMBER,
			requireDomain(),
		);
	},
);

Given(
	'the web session expires before protected account access',
	async function (this: World): Promise<void> {
		const auth = this.getPage('web', 'auth');
		await auth.useExpiredSessionFixture();
		await auth.clearBrowserAuthState();
	},
);

When(
	'the user opens My Tickets with the expired session',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'auth').navigateToUrl(
			`${requireDomain()}${MY_TICKETS_PATH}`,
		);
	},
);

When(
	'the user completes re-authentication for the expired session',
	async function (this: World): Promise<void> {
		const auth = this.getPage('web', 'auth');
		await auth.clearExpiredSessionFixture();
		await auth.loginAsExistingUserOnCheckoutPage(
			TEST_CREDENTIALS.auth.existingEmail,
			TEST_CREDENTIALS.auth.phone || DEFAULT_AUTH_PHONE_NUMBER,
		);
	},
);

Then(
	'the user returns to My Tickets after re-authentication',
	async function (this: World): Promise<void> {
		const auth = this.getPage('web', 'auth');
		await auth.waitForUrl(
			new RegExp(`${MY_TICKETS_PATH}(?:[?#].*)?$`),
			ACCOUNT_MENU_TIMEOUT_MS,
		);
		await auth.waitForAccountMenu(ACCOUNT_MENU_TIMEOUT_MS);
	},
);

Then(
	'the user remains on the My Tickets page',
	async function (this: World): Promise<void> {
		const auth = this.getPage('web', 'auth');
		await auth.waitForUrl(
			new RegExp(`${MY_TICKETS_PATH}(?:[?#].*)?$`),
			ACCOUNT_MENU_TIMEOUT_MS,
		);
	},
);
