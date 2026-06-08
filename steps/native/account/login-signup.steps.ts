import { Given, Then, When } from '@cucumber/cucumber';
import { ensureNative } from '#support/native.utils';
import type { World } from '#support/world';

const DEFAULT_TIMEOUT_MS = 20_000;
const LOGGED_OUT_WAIT_MS = 10_000;
const NEW_USER_EMAIL = 'qa@example.com';

Given(
	"the native user isn't authenticated",
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native login and signup steps');
		await this.getPage('native', 'home').profileTab();
		await this.getPage('native', 'auth').verifyLoginButtonVisible(
			LOGGED_OUT_WAIT_MS,
		);
		await this.getPage('native', 'home').buyTab();
	},
);

Given(
	'the native user is on the Profile entry point',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native login and signup steps');
		await this.getPage('native', 'home').profileTab();
	},
);

When(
	'the native user starts login from the Profile protected action',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native login and signup steps');
		await this.getPage('native', 'auth').loginButton();
	},
);

Then(
	'the native user sees the {string} screen within {int} ms',
	async function (
		this: World,
		screenName: string,
		timeoutMs: number,
	): Promise<void> {
		ensureNative.call(this, 'Native login and signup steps');
		if (screenName !== 'Log In') {
			throw new Error(`Unsupported native auth screen: ${screenName}`);
		}
		await this.getPage('native', 'auth').waitForLoginModal(timeoutMs);
	},
);

When(
	'the native user enters a new email address',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native login and signup steps');
		await this.getPage('native', 'auth').fillNewUserEmailForFavoritesLogin(
			NEW_USER_EMAIL,
		);
	},
);

Then(
	'the native user becomes authenticated within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, 'Native login and signup steps');
		await this.getPage('native', 'auth').waitForEmailFormHidden(timeoutMs);
	},
);

Then(
	'the native user returns to the Profile entry point',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native login and signup steps');
		await this.getPage('native', 'account').waitForViewProfileButton(
			DEFAULT_TIMEOUT_MS,
		);
	},
);
