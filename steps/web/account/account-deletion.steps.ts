/**
 * @see {@link features/web/account/account-deletion.feature}
 */

import { Before, Given, Then, When } from '@cucumber/cucumber';
import { fetchMessages, waitForEmail } from '#drivers/messaging/email.provider';
import { createWebAccountPage } from '#pages/account/account.factories';
import { NO_EMAIL_CONFIRM_WAIT_MS } from '#pages/account/account.page';
import { createWebAuthPage } from '#pages/auth/auth.factories';
import { createWebHomePage } from '#pages/home/home.factories';
import type { ActionResult } from '#pages/home/home.page';
import { HOME_VISIT_STEP_TIMEOUT_MS } from '#pages/home/home.page';
import type { World } from '#support/world';

const AUTH_EMAIL_BASE = 'sgaur.contractor@example.com';
const EMAIL_WAIT_TIMEOUT_MS = 60_000;
const DELETION_MODAL_TIMEOUT_MS = 10_000;
const LOGIN_BUTTON_TIMEOUT_MS = 10_000;
/** Buffer added on top of wait-based timeouts so the Cucumber step doesn't expire first. */
const STEP_TIMEOUT_BUFFER_MS = 5_000;
/** Step timeout for navigation steps (overlay dismissal + nav + page load can exceed 20 s). */
const NAV_STEP_TIMEOUT_MS = 35_000;
/** Polling interval when asserting no email is received. */
const POLL_INTERVAL_MS = 2_000;

function assertSuccess(result: ActionResult): void {
	if (!result.success) throw new Error(result.error ?? 'Action failed');
}

/**
 * Navigate to home and open the login modal so the email form is visible
 * before "the user completes authentication" fills it.
 */
Before(
	{
		tags: '@account and @automation',
		timeout: HOME_VISIT_STEP_TIMEOUT_MS + LOGIN_BUTTON_TIMEOUT_MS,
	},
	async function (this: World): Promise<void> {
		if (!this.adapter) {
			await this.init();
		}
		this.setPage('web', 'auth', createWebAuthPage(this.adapter));
		this.setPage('web', 'home', createWebHomePage(this.adapter));
		this.setPage('web', 'account', createWebAccountPage(this.adapter));
		const result = await this.getPage('web', 'home').visit();
		assertSuccess(result);
		await this.getPage('web', 'auth').waitForLogInButton(
			LOGIN_BUTTON_TIMEOUT_MS,
		);
		await this.getPage('web', 'auth').clickLogInButton();
		await this.getPage('web', 'auth').waitForLoginModal();
	},
);

Given(
	'the user authenticates with a disposable account',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'auth').loginAsNewUserAndReturnEmail(
			AUTH_EMAIL_BASE,
		);
	},
);

Given(
	'the account deletion user is on the My Account page',
	{ timeout: NAV_STEP_TIMEOUT_MS },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'account').navigateToMyAccount();
		await this.getPage('web', 'account').waitForMyAccountPage();
	},
);

Given(
	'the user presses the Request Account Deletion button',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'account').clickRequestDeletion();
	},
);

Given(
	'the user sees the account deletion request modal:',
	{ timeout: DELETION_MODAL_TIMEOUT_MS },
	async function (this: World, docString: string): Promise<void> {
		const titleText = docString.trim();
		await this.getPage('web', 'account').waitForDeletionModal(titleText);
	},
);

When(
	'the user submits the account deletion request',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'account').confirmDeletion();
	},
);

When(
	'the user cancels the account deletion',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'account').cancelDeletion();
	},
);

Then(
	'the user arrives at the "Home" page',
	{ timeout: DELETION_MODAL_TIMEOUT_MS },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'account').waitForHomePage();
	},
);

Then(
	'the account deletion user sees the "Log In" button',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'auth').waitForLogInButton(
			LOGIN_BUTTON_TIMEOUT_MS,
		);
	},
);

Then(
	'the user receives a {string} email',
	{ timeout: EMAIL_WAIT_TIMEOUT_MS + STEP_TIMEOUT_BUFFER_MS },
	async function (this: World, subjectText: string): Promise<void> {
		await waitForEmail({ subjectIncludes: subjectText }, EMAIL_WAIT_TIMEOUT_MS);
	},
);

Then(
	'the user sees the My Account page',
	{ timeout: DELETION_MODAL_TIMEOUT_MS },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'account').waitForMyAccountPage();
	},
);

Then(
	"the user doesn't receive a {string} email",
	{ timeout: NO_EMAIL_CONFIRM_WAIT_MS + STEP_TIMEOUT_BUFFER_MS },
	async function (this: World, subjectText: string): Promise<void> {
		const subjectLower = subjectText.toLowerCase();
		const start = Date.now();
		while (Date.now() - start < NO_EMAIL_CONFIRM_WAIT_MS) {
			const messages = await fetchMessages();
			if (
				messages.some((m) => m.subject.toLowerCase().includes(subjectLower))
			) {
				throw new Error(
					`Expected no email with subject "${subjectText}" but one was received`,
				);
			}
			await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
		}
	},
);

Given(
	'a deleted the app account exists',
	{ timeout: 120_000 },
	async function (this: World): Promise<void> {
		// Pages may not be registered when this step runs as @manual (no Before hook).
		// setPage is idempotent — safe to call even if already set by the Before hook.
		if (!this.adapter) await this.init();
		this.setPage('web', 'auth', createWebAuthPage(this.adapter));
		this.setPage('web', 'home', createWebHomePage(this.adapter));
		this.setPage('web', 'account', createWebAccountPage(this.adapter));
		const homeResult = await this.getPage('web', 'home').visit();
		assertSuccess(homeResult);
		await this.getPage('web', 'auth').waitForLogInButton(
			LOGIN_BUTTON_TIMEOUT_MS,
		);
		await this.getPage('web', 'auth').clickLogInButton();
		await this.getPage('web', 'auth').waitForLoginModal();

		this.deletedAccountEmail = await this.getPage(
			'web',
			'auth',
		).loginAsNewUserAndReturnEmail(AUTH_EMAIL_BASE);
		await this.getPage('web', 'account').navigateToMyAccount();
		await this.getPage('web', 'account').waitForMyAccountPage();
		await this.getPage('web', 'account').clickRequestDeletion();
		await this.getPage('web', 'account').waitForDeletionModal(
			'Confirm Your Request',
		);
		await this.getPage('web', 'account').confirmDeletion();
		await this.getPage('web', 'account').waitForHomePage();
	},
);

Given(
	'the user is on the "Log In" modal',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'auth').clickLogInButton();
		await this.getPage('web', 'auth').waitForLoginModal();
	},
);

Given(
	'the account deletion user enters the email address used for the deleted account',
	async function (this: World): Promise<void> {
		if (!this.deletedAccountEmail) {
			throw new Error(
				'"a deleted the app account exists" must run before this step',
			);
		}
		await this.getPage('web', 'auth').fillEmail(this.deletedAccountEmail);
	},
);

When(
	'the account deletion user submits the email address',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'auth').submitEmail();
	},
);

Then(
	'the user sees the "My Tickets" dropdown',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'account').waitForMyTicketsDropdown();
	},
);
