/**
 * @see {@link features/web/auth/favorites-login-gate.feature}
 */
// cspell:words favorited

import { Given, Then, When } from '@cucumber/cucumber';
import { TEST_CREDENTIALS } from '#support/config/test-credentials.config';
import type { World } from '#support/world';

const MODAL_TIMEOUT_MS = 5_000;

Given(
	'the user is on a performer listing page',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'auth').visitFavoritesLoginPerformerPage();
	},
);

Given(
	'the user is on a venue listing page',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'auth').visitFavoritesLoginVenuePage();
	},
);

Given('the user holds existing favorite items', function (): void {
	// Existing account setup is owned by the shared auth fixture account.
});

When(
	'the user presses the heart icon on the seeded Popular Events event card',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'auth').pressPopularEventsFavoriteButton();
	},
);

When(
	'the user presses the heart icon in the performer header',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'auth').pressHeaderFavoriteButton();
	},
);

When(
	'the user presses the heart icon in the venue header',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'auth').pressHeaderFavoriteButton();
	},
);

When(
	'the user presses the {string} button in the favorites login gate',
	async function (this: World, buttonName: string): Promise<void> {
		await this.getPage('web', 'auth').pressFavoriteLoginButton(buttonName);
	},
);

When(
	'the user enters a new account email address',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'auth').fillNewUserEmailForFavoritesLogin(
			TEST_CREDENTIALS.auth.newUserBaseEmail,
		);
	},
);

When(
	'the user enters the existing account email address',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'auth').fillEmail(
			TEST_CREDENTIALS.auth.existingEmail,
		);
	},
);

When(
	'the user chooses "My Favorites" from the account menu',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'auth').openMyFavoritesFromAccountMenu();
	},
);

Then(
	'the user sees the {string} heading within {int} ms',
	async function (
		this: World,
		headingText: string,
		timeoutMs: number,
	): Promise<void> {
		await this.getPage('web', 'auth').waitForFavoriteLoginHeading(
			headingText,
			timeoutMs,
		);
	},
);

Then(
	'the user sees the message {string} within {int} ms',
	async function (
		this: World,
		messageText: string,
		timeoutMs: number,
	): Promise<void> {
		await this.getPage('web', 'auth').waitForFavoriteLoginMessage(
			messageText,
			timeoutMs,
		);
	},
);

Then(
	'the user sees the {string} button within {int} ms',
	async function (
		this: World,
		buttonText: string,
		timeoutMs: number,
	): Promise<void> {
		await this.getPage('web', 'auth').waitForFavoriteLoginButton(
			buttonText,
			timeoutMs,
		);
	},
);

Then(
	'the user sees the {string} toast message',
	async function (this: World, toastText: string): Promise<void> {
		await this.getPage('web', 'auth').waitForFavoriteToast(
			toastText,
			MODAL_TIMEOUT_MS,
		);
	},
);

Then(
	'the heart icon in the performer header appears filled',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'auth').waitForHeaderFavoriteFilled(
			MODAL_TIMEOUT_MS,
		);
	},
);

Then(
	'the page URL includes a {string} parameter',
	function (this: World, parameterName: string): void {
		this.getPage('web', 'auth').expectCurrentUrlHasParameter(parameterName);
	},
);

Then(
	'the user arrives at the My Favorites page',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'auth').waitForMyFavoritesPage(MODAL_TIMEOUT_MS);
	},
);

Then(
	'the previously favorited items appear on the My Favorites page',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'auth').waitForMyFavoritesContent(
			MODAL_TIMEOUT_MS,
		);
	},
);
