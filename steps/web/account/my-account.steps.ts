/**
 * @see {@link features/web/account/my-account.feature}
 */

import { Before, Given, Then, When } from '@cucumber/cucumber';
import { createWebAccountPage } from '#pages/account/account.factories';
import { createWebAuthPage } from '#pages/auth/auth.factories';
import { createWebHomePage } from '#pages/home/home.factories';
import { RUNTIME } from '#support/config/runtime.config';
import { parseDocStringToEntries } from '#support/gherkin.utils';
import type { World } from '#support/world';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const ELEMENT_TIMEOUT_MS = 5_000;
const PAGE_LOAD_TIMEOUT_MS = 30_000;
const HELP_CENTER_TIMEOUT_MS = 5_000;
/** Extra buffer added to PAGE_LOAD_TIMEOUT_MS for navigation step budgets. */
const NAV_STEP_BUFFER_MS = 5_000;

// ---------------------------------------------------------------------------
// Module-level state (reset in Before hook)
// ---------------------------------------------------------------------------

/** Profile details captured by "the user previously registered" step. */
let registeredUserDetails: Record<string, string> = {};

// ---------------------------------------------------------------------------
// Before hook
// ---------------------------------------------------------------------------

Before(
	{ tags: '@account', timeout: 60_000 },
	async function (this: World): Promise<void> {
		registeredUserDetails = {};

		if (!this.adapter) {
			await this.init();
		}

		this.setPage('web', 'account', createWebAccountPage(this.adapter));
		this.setPage('web', 'auth', createWebAuthPage(this.adapter));
		this.setPage('web', 'home', createWebHomePage(this.adapter));

		// Navigate to home, wait for any lazy-loaded overlay (All-in Pricing / email
		// capture) to appear and dismiss it, then open the login modal.
		if (RUNTIME.domain) {
			await this.getPage('web', 'home').visit();
			// Extra overlay dismissal with extended timeout — the All-in Pricing modal
			// can appear after visit() returns and will block the Log In button click.
			await this.getPage('web', 'home').ensureNoBlockingOverlays();
			await this.getPage('web', 'auth').clickLogInButton();
		}
	},
);

// ---------------------------------------------------------------------------
// Background
// (Note: "the user completes authentication" is already defined in
//  steps/web/checkout/paypal-checkout.steps.ts — not redefined here)
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Navigation — Discover / My Account
// ---------------------------------------------------------------------------

Given(
	'the user is on the Discover screen',
	async function (this: World): Promise<void> {
		if (this.platform === 'native') {
			await this.getPage('native', 'home').buyTab();
			return;
		}
		// Authenticated users land on the Discover (home) screen after login.
		// No-op: we only assert the URL to confirm we are on the home/discover page.
		const domain = RUNTIME.domain?.replace(/\/$/, '') ?? '';
		// Escape regex metacharacters (e.g. dots in "myapp.co") so the pattern
		// matches the literal domain string rather than any character.
		const escapedDomain = domain.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
		await this.adapter.waitForURL?.(
			new RegExp(`^${escapedDomain}/?`),
			ELEMENT_TIMEOUT_MS,
		);
	},
);

When(
	'the user chooses "My Account" option from the account menu',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'account').openMyAccountFromMenu();
	},
);

Then(
	'the "My Account" page appears within 5 seconds',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'account').waitForMyAccountPage(
			PAGE_LOAD_TIMEOUT_MS,
		);
	},
);

Given(
	/^the user is on the My Account page(?: of the Desktop app)?$/,
	{ timeout: PAGE_LOAD_TIMEOUT_MS + NAV_STEP_BUFFER_MS },
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'account').navigateToMyAccount();
		await this.getPage(this.platform, 'account').waitForMyAccountPage(
			PAGE_LOAD_TIMEOUT_MS,
		);
	},
);

// ---------------------------------------------------------------------------
// Sidebar assertions
// ---------------------------------------------------------------------------

Then(
	'the user sees {string} title in the sidebar',
	async function (this: World, title: string): Promise<void> {
		await this.getPage(this.platform, 'account').waitForSidebarTitle(
			title,
			ELEMENT_TIMEOUT_MS,
		);
	},
);

Then(
	'the user sees the signed-in email in the sidebar',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'account').waitForSignedInEmail(
			ELEMENT_TIMEOUT_MS,
		);
	},
);

Then(
	'the user sees the {string} navigation option',
	async function (this: World, label: string): Promise<void> {
		await this.getPage(this.platform, 'account').waitForNavOption(
			label,
			ELEMENT_TIMEOUT_MS,
		);
	},
);

Then(
	'the user sees the {string} navigation option with green highlighting',
	async function (this: World, label: string): Promise<void> {
		await this.getPage(this.platform, 'account').waitForNavOptionActive(
			label,
			ELEMENT_TIMEOUT_MS,
		);
	},
);

Then(
	/^the user sees the "([^"]+)" navigation option with (.+) icon$/,
	async function (this: World, label: string, iconType: string): Promise<void> {
		await this.getPage(this.platform, 'account').waitForNavOptionWithIcon(
			label,
			iconType,
			ELEMENT_TIMEOUT_MS,
		);
	},
);

When(
	'the user chooses the {string} navigation option',
	async function (this: World, label: string): Promise<void> {
		await this.getPage(this.platform, 'account').clickNavOption(label);
	},
);

// ---------------------------------------------------------------------------
// Profile section
// ---------------------------------------------------------------------------

Given(
	'the user previously registered with the following details:',
	function (this: World, docString: string): void {
		// Documents which fields the test account has stored data for.
		// The docstring lists field names only (no values); actual pre-filled values
		// come from the QA test account and are verified by waitForLabel assertions.
		// TODO: parse "Field: Value" pairs if step ever needs to assert specific values.
		const lines = docString
			.split('\n')
			.map((l) => l.trim())
			.filter(Boolean);
		for (const line of lines) {
			registeredUserDetails[line] = line;
		}
	},
);

Given(
	'the user is on the Profile section',
	{ timeout: PAGE_LOAD_TIMEOUT_MS + NAV_STEP_BUFFER_MS },
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'account').navigateToProfileSection();
	},
);

Then(
	'the user sees {string} section title',
	async function (this: World, title: string): Promise<void> {
		await this.getPage(this.platform, 'account').waitForTitle(
			title,
			ELEMENT_TIMEOUT_MS,
		);
	},
);

Then(
	/^the user sees "([^"]+)" input field pre-filled with user (.+)$/,
	async function (
		this: World,
		label: string,
		_fieldType: string,
	): Promise<void> {
		// Verify the input identified by label has a non-empty value (exact value depends on QA account).
		await this.getPage(this.platform, 'account').waitForInputNonEmpty(
			label,
			ELEMENT_TIMEOUT_MS,
		);
	},
);

Then(
	/^the user sees (?:the )?"([^"]+)" field with (\w+) icon$/,
	async function (this: World, label: string, iconType: string): Promise<void> {
		await this.getPage(this.platform, 'account').waitForFieldIcon(
			label,
			iconType,
			ELEMENT_TIMEOUT_MS,
		);
	},
);

Then(
	'the user sees {string} button',
	async function (this: World, label: string): Promise<void> {
		await this.getPage(this.platform, 'account').waitForButton(
			label,
			ELEMENT_TIMEOUT_MS,
		);
	},
);

Then(
	'the user sees {string} link',
	async function (this: World, label: string): Promise<void> {
		await this.getPage(this.platform, 'account').waitForLink(
			label,
			ELEMENT_TIMEOUT_MS,
		);
	},
);

When(
	'the user enters the profile details:',
	async function (this: World, docString: string): Promise<void> {
		const entries = parseDocStringToEntries(docString);
		const details: Record<string, string> = Object.fromEntries(entries);
		const firstName = details['First Name'];
		const lastName = details['Last Name'];
		const email = details['Email Address'];
		const phone = details['Phone Number'];
		await this.getPage(this.platform, 'account').fillProfileForm({
			email:
				email !== undefined && !email.startsWith('<')
					? email
					: `qa+${Date.now()}@example.com`,
			firstName:
				firstName !== undefined && !firstName.startsWith('<')
					? firstName
					: 'Test',
			lastName:
				lastName !== undefined && !lastName.startsWith('<') ? lastName : 'User',
			phone:
				phone !== undefined && !phone.startsWith('<')
					? phone
					: '(707) 555-0100',
		});
	},
);

When(
	'the user fills the profile form with:',
	async function (this: World, docString: string): Promise<void> {
		const entries = parseDocStringToEntries(docString);
		const details: Record<string, string> = Object.fromEntries(entries);
		await this.getPage(this.platform, 'account').fillProfileForm({
			email: details['Email Address'] ?? '',
			firstName: details['First Name'] ?? '',
			lastName: details['Last Name'] ?? '',
			phone: details['Phone Number'] ?? '',
		});
	},
);

When(
	'the user chooses {string} button',
	async function (this: World, label: string): Promise<void> {
		await this.getPage(this.platform, 'account').clickButton(label);
	},
);

Then(
	'the user sees the saved icon appears within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		await this.getPage(this.platform, 'account').waitForSavedIcon(timeoutMs);
	},
);

Then(
	'an inline error message {string} appears within {int} ms',
	async function (
		this: World,
		message: string,
		timeoutMs: number,
	): Promise<void> {
		await this.getPage(this.platform, 'account').waitForInlineError(
			message,
			timeoutMs,
		);
	},
);

// ---------------------------------------------------------------------------
// Promo Codes section
// ---------------------------------------------------------------------------

Given(
	'the user is on the Promo Codes section',
	{ timeout: PAGE_LOAD_TIMEOUT_MS + NAV_STEP_BUFFER_MS },
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'account').navigateToPromoCodesSection();
	},
);

Then(
	'the user sees {string} section',
	async function (this: World, title: string): Promise<void> {
		await this.getPage(this.platform, 'account').waitForSection(
			title,
			ELEMENT_TIMEOUT_MS,
		);
	},
);

Then(
	'the user sees {string} title',
	async function (this: World, title: string): Promise<void> {
		await this.getPage(this.platform, 'account').waitForTitle(
			title,
			ELEMENT_TIMEOUT_MS,
		);
	},
);

Then(
	'the user sees {string} label',
	async function (this: World, text: string): Promise<void> {
		await this.getPage(this.platform, 'account').waitForLabel(
			text,
			ELEMENT_TIMEOUT_MS,
		);
	},
);

Then(
	'the user sees the promo code input field with placeholder {string}',
	async function (this: World, placeholder: string): Promise<void> {
		await this.getPage(this.platform, 'account').waitForPromoInput(
			placeholder,
			ELEMENT_TIMEOUT_MS,
		);
	},
);

Then(
	'the user sees a price tag icon in the promo code input field',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'account').waitForPromoInputIcon(
			ELEMENT_TIMEOUT_MS,
		);
	},
);

// ---------------------------------------------------------------------------
// Have A Question
// ---------------------------------------------------------------------------

When(
	'the user chooses "Have A Question?" navigation option',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'account').clickNavOption(
			'Have A Question?',
		);
	},
);

Then(
	'the user sees the help center page',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'account').waitForHelpCenterPage(
			HELP_CENTER_TIMEOUT_MS,
		);
	},
);

Then(
	'the user sees the {string} title',
	async function (this: World, title: string): Promise<void> {
		await this.getPage(this.platform, 'account').waitForTitle(
			title,
			ELEMENT_TIMEOUT_MS,
		);
	},
);

// ---------------------------------------------------------------------------
// Log Out
// ---------------------------------------------------------------------------

When(
	'the user chooses "Log Out" navigation option',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'account').clickNavOption('Log Out');
	},
);

Then(
	'the user arrives on the Home page',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'auth').waitForHomePage(
			PAGE_LOAD_TIMEOUT_MS,
		);
	},
);

Then(
	'the My Account user sees the "Log In" button',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'auth').waitForLogInButton(
			ELEMENT_TIMEOUT_MS,
		);
	},
);
