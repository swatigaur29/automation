/**
 * @see {@link features/web/auth/login.feature}
 */

import { Before, Given, Then, When } from '@cucumber/cucumber';
import { waitForSms } from '#drivers/messaging/sms.provider';
import { extractSmsCodeFromBody } from '#drivers/messaging/sms.utils';
import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import { createWebAuthPage } from '#pages/auth/auth.factories';
import { createWebHomePage } from '#pages/home/home.factories';
import { createWebListingPage } from '#pages/listing/listing.factories';
import { createWebListingDetailPage } from '#pages/listing-details/listing-detail.factories';
import { RUNTIME } from '#support/config/runtime.config';
import type { World } from '#support/world';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const ELEMENT_TIMEOUT = 5_000;
const LOGIN_TIMEOUT = 30_000;
const SMS_TIMEOUT = 30_000;
const MAGIC_LINK_TIMEOUT = 60_000;
const STEP_BUFFER_MS = 5_000;
/** Total budget for the "completes login from first tab" step (SMS wait + login + buffer). */
const MULTI_TAB_COMPLETE_LOGIN_TIMEOUT =
	SMS_TIMEOUT + LOGIN_TIMEOUT + STEP_BUFFER_MS;

const CODE_INCLUDES = 'Your the app Login verification code is:';

const EXISTING_USER_EMAIL =
	// biome-ignore lint/style/noProcessEnv: test credentials from env or fallback
	process.env.QA_LOGIN_EXISTING_EMAIL ?? 'qa+21020721@example.com';
const EXISTING_USER_PHONE =
	// biome-ignore lint/style/noProcessEnv: test credentials from env or fallback
	process.env.QA_LOGIN_PHONE_NUMBER ?? '(747) 349-4115';
const MAGIC_LINK_EMAIL =
	// biome-ignore lint/style/noProcessEnv: Gmail account and fallback — no phone on account
	process.env.QA_LOGIN_MAGIC_LINK_EMAIL ?? process.env.GMAIL_USER_ID ?? '';
const NEW_USER_BASE_EMAIL =
	// biome-ignore lint/style/noProcessEnv: base email for generating unique new-user addresses
	process.env.QA_LOGIN_NEW_USER_BASE_EMAIL ?? 'qa@example.com';

type LoginScenarioState = {
	capturedPageUrl: string;
	magicLinkRequestedAt: number;
	otpRequestedAt: number;
	receivedMagicLink: string;
	receivedOtpCode: string | null;
	tab2Adapter: DriverAdapter | null;
	testEmail: string;
	testPhone: string;
};

function createLoginScenarioState(): LoginScenarioState {
	return {
		capturedPageUrl: '',
		magicLinkRequestedAt: 0,
		otpRequestedAt: 0,
		receivedMagicLink: '',
		receivedOtpCode: '',
		tab2Adapter: null,
		testEmail: '',
		testPhone: '',
	};
}

const scenarioState = new WeakMap<World, LoginScenarioState>();

function getState(world: World): LoginScenarioState {
	const existing = scenarioState.get(world);
	if (existing) return existing;

	const state = createLoginScenarioState();
	scenarioState.set(world, state);
	return state;
}

// ---------------------------------------------------------------------------
// Before hook
// ---------------------------------------------------------------------------

Before(async function (this: World): Promise<void> {
	const previousState = scenarioState.get(this);
	if (
		previousState?.tab2Adapter &&
		typeof (
			previousState.tab2Adapter as unknown as { close?: () => Promise<void> }
		).close === 'function'
	) {
		await (
			previousState.tab2Adapter as unknown as { close(): Promise<void> }
		).close();
	}
	scenarioState.set(this, createLoginScenarioState());

	if (!this.adapter) {
		await this.init();
	}
	this.setPage('web', 'auth', createWebAuthPage(this.adapter));
	this.setPage('web', 'home', createWebHomePage(this.adapter));
	this.setPage('web', 'listing', createWebListingPage(this.adapter));
	this.setPage(
		'web',
		'listingDetail',
		createWebListingDetailPage(this.adapter),
	);
});

// ---------------------------------------------------------------------------
// Helper: navigate to a named page
// ---------------------------------------------------------------------------

const DOMAIN_RELATIVE_PAGES: Record<string, string> = {
	home: '/',
	home_page: '/',
	login_page: '/login',
	my_tickets_page: '/my-tickets',
};

async function navigateToPage(pageName: string, world: World): Promise<void> {
	const path = DOMAIN_RELATIVE_PAGES[pageName];
	const state = getState(world);

	if (path) {
		const domain = RUNTIME.domain;
		if (!domain) throw new Error('DOMAIN environment variable is required');
		await world.getPage('web', 'auth').navigateToUrl(`${domain}${path}`);
		state.capturedPageUrl = `${domain}${path}`;
		return;
	}

	// Dynamic pages that require navigating through the home page.
	switch (pageName) {
		case 'listing_page': {
			await world.getPage('web', 'home').visit();
			await world.getPage('web', 'home').selectMetro('Dallas');
			await world.getPage('web', 'home').selectPopularEvent(2);
			state.capturedPageUrl = world.adapter.url?.() ?? '';
			break;
		}
		case 'listing_detail_page': {
			await world.getPage('web', 'home').visit();
			await world.getPage('web', 'home').selectMetro('Dallas');
			await world.getPage('web', 'home').selectPopularEvent(2);
			await world.getPage('web', 'listing').selectListing(0);
			state.capturedPageUrl = world.adapter.url?.() ?? '';
			break;
		}
		default:
			throw new Error(
				`Unknown page "${pageName}". Supported values: home_page, listing_page, listing_detail_page, login_page, my_tickets_page`,
			);
	}
}

// ---------------------------------------------------------------------------
// Background steps
// ---------------------------------------------------------------------------

Given(
	'the user visits the website',
	{ timeout: 30_000 },
	async function (this: World) {
		await this.getPage(this.platform, 'home').visit();
		await this.getPage(this.platform, 'home').selectMetro('Dallas');
	},
);

Given('the user receives a valid email address', function (this: World) {
	getState(this).testEmail = EXISTING_USER_EMAIL;
});

Given('the user receives access to a mobile device', function (this: World) {
	getState(this).testPhone = EXISTING_USER_PHONE;
});

// ---------------------------------------------------------------------------
// Account type steps
// ---------------------------------------------------------------------------

Given('the user possesses a the app account', function (this: World) {
	const state = getState(this);
	state.testEmail = EXISTING_USER_EMAIL;
	state.testPhone = EXISTING_USER_PHONE;
});

Given(
	"the user doesn't have a phone number added to the account",
	function (this: World) {
		if (!MAGIC_LINK_EMAIL) {
			throw new Error(
				'QA_LOGIN_MAGIC_LINK_EMAIL (or GMAIL_USER_ID) must be set for magic link scenarios',
			);
		}
		const state = getState(this);
		state.testEmail = MAGIC_LINK_EMAIL;
		state.testPhone = '';
	},
);

Given("the user doesn't possess a the app account", function (this: World) {
	const base = NEW_USER_BASE_EMAIL;
	const separator = base.includes('+') ? '-' : '+';
	const [local = '', domain = ''] = base.split('@');
	const state = getState(this);
	state.testEmail = `${local}${separator}${Date.now()}@${domain}`;
	state.testPhone = '';
});

const ACCOUNT_SETUP_TIMEOUT = 30_000;
const ACCOUNT_DELETION_TIMEOUT = 10_000;
/** Total budget for the deleted-account setup step (register + delete + logout + buffer). */
const DELETED_ACCOUNT_STEP_TIMEOUT =
	ACCOUNT_SETUP_TIMEOUT +
	ACCOUNT_DELETION_TIMEOUT +
	ACCOUNT_DELETION_TIMEOUT +
	ACCOUNT_DELETION_TIMEOUT +
	STEP_BUFFER_MS;

Given(
	'the user previously deleted the the app account',
	{ timeout: DELETED_ACCOUNT_STEP_TIMEOUT },
	async function (this: World) {
		// Generate a unique email for this run.
		const base = NEW_USER_BASE_EMAIL;
		const separator = base.includes('+') ? '-' : '+';
		const [local = '', domain = ''] = base.split('@');
		const email = `${local}${separator}${Date.now()}@${domain}`;

		// Register the account by logging in as a new user from the home page.
		await this.getPage(this.platform, 'home').visit();
		await this.getPage(this.platform, 'home').selectMetro('Dallas');
		await this.getPage(this.platform, 'auth').openLoginModal(ELEMENT_TIMEOUT);
		await this.getPage(this.platform, 'auth').waitForLoginModal(
			ELEMENT_TIMEOUT,
		);
		await this.getPage(this.platform, 'auth').fillEmail(email);
		await this.getPage(this.platform, 'auth').clickSubmit();
		await this.getPage(this.platform, 'auth').verifyLoggedIn(
			ACCOUNT_SETUP_TIMEOUT,
		);

		// Delete the account via the My Account page.
		await this.getPage(this.platform, 'auth').navigateToMyAccountPage(
			ACCOUNT_DELETION_TIMEOUT,
		);
		await this.getPage(this.platform, 'auth').requestAccountDeletion(
			ACCOUNT_DELETION_TIMEOUT,
		);
		await this.getPage(this.platform, 'auth').confirmAccountDeletion(
			ACCOUNT_DELETION_TIMEOUT,
		);

		// Wait for the session to end (Login button re-appears in the header).
		await this.getPage(this.platform, 'auth').verifyLoginButtonVisible(
			ACCOUNT_DELETION_TIMEOUT,
		);

		const state = getState(this);
		state.testEmail = email;
		state.testPhone = '';
	},
);

// ---------------------------------------------------------------------------
// Navigation steps
// ---------------------------------------------------------------------------

Given(
	/^the user starts login from the (?!checkout page$)(?!home page$)(\w+) page$/,
	{ timeout: 60_000 },
	async function (this: World, pageName: string) {
		await navigateToPage(pageName, this);
	},
);

Then(
	/^the user remains on the (?!checkout page$)(\w+) page$/,
	function (this: World, pageName: string) {
		const currentUrl = this.adapter.url?.() ?? '';
		const path = DOMAIN_RELATIVE_PAGES[pageName];

		if (path) {
			const currentPath = new URL(currentUrl).pathname;
			if (currentPath !== path) {
				throw new Error(
					`Expected to be on "${pageName}" (path: ${path}) but current URL is: ${currentUrl}`,
				);
			}
			return;
		}
		const { capturedPageUrl } = getState(this);
		if (capturedPageUrl) {
			const expectedBase = capturedPageUrl.split(/[?#]/)[0] ?? '';
			const actualBase = currentUrl.split(/[?#]/)[0] ?? '';
			if (actualBase !== expectedBase) {
				throw new Error(
					`Expected to remain on "${pageName}" (${capturedPageUrl}) but current URL is: ${currentUrl}`,
				);
			}
		}
	},
);

// ---------------------------------------------------------------------------
// Login modal steps
// ---------------------------------------------------------------------------

When(
	'the user presses the Login button in the header',
	async function (this: World) {
		await this.getPage(this.platform, 'auth').openLoginModal(ELEMENT_TIMEOUT);
	},
);

Then(
	'the user sees the "Log In" modal within {int} ms',
	async function (this: World, timeoutMs: number) {
		await this.getPage(this.platform, 'auth').waitForLoginModal(timeoutMs);
	},
);

Given('the user opened the "Log In" modal', async function (this: World) {
	await this.getPage(this.platform, 'auth').openLoginModal(ELEMENT_TIMEOUT);
	await this.getPage(this.platform, 'auth').waitForLoginModal(ELEMENT_TIMEOUT);
});

When('the user enters the email address', async function (this: World) {
	const { testEmail } = getState(this);
	if (!testEmail)
		throw new Error(
			'testEmail is not set — run the account-type Given step first',
		);
	await this.getPage(this.platform, 'auth').fillEmail(testEmail);
});

When(
	'the user enters the email address used for the deleted account',
	async function (this: World) {
		const { testEmail } = getState(this);
		if (!testEmail)
			throw new Error(
				'testEmail is not set — run the deleted-account Given step first',
			);
		await this.getPage(this.platform, 'auth').fillEmail(testEmail);
	},
);

When('the user submits the email address', async function (this: World) {
	const state = getState(this);
	state.otpRequestedAt = Date.now();
	state.magicLinkRequestedAt = state.otpRequestedAt;
	await this.getPage(this.platform, 'auth').clickSubmit();
});

When(
	'the user types {string} into the email address field',
	async function (this: World, invalidEmail: string) {
		await this.getPage(this.platform, 'auth').fillEmail(invalidEmail);
	},
);

// ---------------------------------------------------------------------------
// OTP steps
// ---------------------------------------------------------------------------

Then(
	'the user receives a confirmation code on the mobile',
	{ timeout: SMS_TIMEOUT + STEP_BUFFER_MS },
	async function (this: World) {
		const state = getState(this);
		const { testPhone } = state;
		if (!testPhone)
			throw new Error(
				'testPhone is not set — run the account-type Given step first',
			);
		const onlyAfter =
			state.otpRequestedAt !== 0 ? state.otpRequestedAt : Date.now();
		try {
			const sms = await waitForSms(
				testPhone,
				{ bodyIncludes: CODE_INCLUDES, onlyAfter },
				SMS_TIMEOUT,
			);
			const code = extractSmsCodeFromBody(sms);
			if (!code) {
				throw new Error(
					`Could not extract OTP from SMS id=${sms.id ?? 'unknown'} [REDACTED SMS BODY]`,
				);
			}
			state.receivedOtpCode = code;
		} catch (err) {
			const otpVisible = await this.getPage(
				this.platform,
				'auth',
			).isOtpScreenVisible();
			if (!otpVisible) throw err;
			state.receivedOtpCode = null;
		}
	},
);

Then('the user enters the confirmation code', async function (this: World) {
	const { receivedOtpCode } = getState(this);
	if (!receivedOtpCode)
		throw new Error('receivedOtpCode is not set — OTP must be received first');
	await this.getPage(this.platform, 'auth').fillConfirmationCode(
		receivedOtpCode,
	);
});

Then(
	'the user enters the invalid confirmation code',
	async function (this: World) {
		await this.getPage(this.platform, 'auth').fillConfirmationCode('000000');
	},
);

Then('the user omits the confirmation code', async function (this: World) {
	// Click the field to mark it as touched in the app's form state without entering a value.
	// the app only shows "SMS code required" after the field has been interacted with.
	await this.getPage(this.platform, 'auth').touchOtpField();
});

Then('the user presses the submit button', async function (this: World) {
	await this.getPage(this.platform, 'auth').submitConfirmationCodeForm();
});

Then(
	'the user sees the submit button enabled automatically',
	async function (this: World) {
		// the app enables the submit button once the OTP field is filled.
		await this.getPage(this.platform, 'auth').verifySubmitButtonEnabled(
			ELEMENT_TIMEOUT,
		);
	},
);

Then(
	'the confirmation code submitted automatically',
	{ timeout: LOGIN_TIMEOUT + STEP_BUFFER_MS },
	async function (this: World) {
		await this.getPage(this.platform, 'auth').waitForLoginComplete(
			LOGIN_TIMEOUT,
		);
	},
);

Then(
	'the invalid confirmation code is rejected automatically',
	{ timeout: LOGIN_TIMEOUT + STEP_BUFFER_MS },
	async function (this: World) {
		await this.getPage(this.platform, 'auth').waitForConfirmationCodeRejected(
			LOGIN_TIMEOUT,
		);
	},
);

// ---------------------------------------------------------------------------
// Magic link steps
// ---------------------------------------------------------------------------

Then(
	'the user receives a magic link on the email inbox',
	{ timeout: MAGIC_LINK_TIMEOUT + STEP_BUFFER_MS },
	async function (this: World) {
		const state = getState(this);
		const { testEmail } = state;
		if (!testEmail)
			throw new Error('testEmail is not set for magic link scenario');
		state.receivedMagicLink = await this.getPage(
			this.platform,
			'auth',
		).fetchMagicLink(
			testEmail,
			MAGIC_LINK_TIMEOUT,
			state.magicLinkRequestedAt !== 0 ? state.magicLinkRequestedAt : undefined,
		);
	},
);

Then(
	'the user presses the magic link received on the email inbox',
	async function (this: World) {
		const { receivedMagicLink } = getState(this);
		if (!receivedMagicLink)
			throw new Error(
				'Magic link was not received — run the magic link receive step first',
			);
		await this.getPage(this.platform, 'auth').navigateToUrl(receivedMagicLink);
	},
);

// ---------------------------------------------------------------------------
// Post-login verification steps
// ---------------------------------------------------------------------------

Then(
	'the user sees the "My Tickets" dropdown at the top right corner of the page within {int} ms',
	async function (this: World, timeoutMs: number) {
		await this.getPage(this.platform, 'auth').verifyLoggedIn(timeoutMs);
	},
);

Then("the user isn't logged in", async function (this: World) {
	await this.getPage(this.platform, 'auth').verifyNotLoggedIn();
});

Then('the user remains on the "Log In" modal', async function (this: World) {
	await this.getPage(this.platform, 'auth').verifyLoginModalOpen();
});

Then(
	'the user sees an error message: within {int} ms',
	async function (this: World, timeoutMs: number, docString: string) {
		const errorText = docString.trim();
		await this.getPage(this.platform, 'auth').verifyOtpError(
			errorText,
			timeoutMs,
		);
	},
);

Then(
	'the user sees the error message within {int} ms',
	async function (this: World, timeoutMs: number, errorMessage: string) {
		await this.getPage(this.platform, 'auth').verifyEmailValidationError(
			errorMessage.trim(),
			timeoutMs,
		);
	},
);

Then('the "Log In" modal remains open', async function (this: World) {
	await this.getPage(this.platform, 'auth').verifyLoginModalOpen();
});

// ---------------------------------------------------------------------------
// Close modal steps
// ---------------------------------------------------------------------------

When('the user closes the "Log In" modal', async function (this: World) {
	await this.getPage(this.platform, 'auth').closeLoginModal(ELEMENT_TIMEOUT);
});

Then('the "Log In" modal closes', async function (this: World) {
	await this.getPage(this.platform, 'auth').verifyLoginModalClosed(
		ELEMENT_TIMEOUT,
	);
});

Then('the user sees the Log In header button', async function (this: World) {
	await this.getPage(this.platform, 'auth').verifyLoginButtonVisible(
		ELEMENT_TIMEOUT,
	);
});

Then(
	'the user doesn\'t see the "My Tickets" dropdown',
	async function (this: World) {
		await this.getPage(this.platform, 'auth').verifyNotLoggedIn();
	},
);

// ---------------------------------------------------------------------------
// Multi-tab scenario steps
// ---------------------------------------------------------------------------

Given(
	'the user opened the "Log In" modal in one tab',
	async function (this: World) {
		// Tab 1: open the login modal in the current page.
		await this.getPage(this.platform, 'auth').openLoginModal(ELEMENT_TIMEOUT);
		await this.getPage(this.platform, 'auth').waitForLoginModal(
			ELEMENT_TIMEOUT,
		);
	},
);

When(
	'the user presses the Login button in another tab',
	{ timeout: ELEMENT_TIMEOUT * 2 + STEP_BUFFER_MS },
	async function (this: World) {
		if (!this.adapter.newTab) {
			throw new Error(
				'newTab() is not supported by the current driver adapter',
			);
		}
		const state = getState(this);
		const domain = RUNTIME.domain;
		if (!domain) throw new Error('DOMAIN environment variable is required');

		state.tab2Adapter = await this.adapter.newTab();
		await state.tab2Adapter.goto?.(domain);
		await state.tab2Adapter.bringToFront?.();

		const tab2Auth = createWebAuthPage(state.tab2Adapter);
		await tab2Auth.openLoginModal(ELEMENT_TIMEOUT);
		await tab2Auth.waitForLoginModal(ELEMENT_TIMEOUT);

		// Return focus to Tab 1 so subsequent steps operate on it by default.
		await this.adapter.bringToFront?.();
	},
);

When(
	'the user completes login from the first tab',
	{ timeout: MULTI_TAB_COMPLETE_LOGIN_TIMEOUT },
	async function (this: World) {
		const { testEmail, testPhone } = getState(this);
		if (!testEmail)
			throw new Error(
				'testEmail is not set — run the account-type Given step first',
			);
		if (!testPhone)
			throw new Error(
				'testPhone is not set — run the account-type Given step first',
			);

		// Bring Tab 1 to front and complete the full OTP login flow.
		await this.adapter.bringToFront?.();
		const auth = this.getPage(this.platform, 'auth');
		await auth.fillEmail(testEmail);
		const onlyAfter = Date.now();
		await auth.clickSubmit();

		const sms = await waitForSms(
			testPhone,
			{ bodyIncludes: CODE_INCLUDES, onlyAfter },
			SMS_TIMEOUT,
		);
		const code = extractSmsCodeFromBody(sms);
		if (!code)
			throw new Error(
				`Could not extract OTP from SMS id=${sms.id ?? 'unknown'} [REDACTED SMS BODY]`,
			);

		await auth.fillConfirmationCode(code);
		await auth.waitForLoginComplete(LOGIN_TIMEOUT);
	},
);

Then('the user refreshes second tab page', async function (this: World) {
	const { tab2Adapter } = getState(this);
	if (!tab2Adapter)
		throw new Error(
			'tab2Adapter is not set — run the "presses the Login button in another tab" step first',
		);
	await tab2Adapter.bringToFront?.();
	const currentUrl = tab2Adapter.url?.() ?? RUNTIME.domain ?? '';
	await tab2Adapter.goto?.(currentUrl);
});

Then(
	'the "Log In" modal closes in the second tab',
	async function (this: World) {
		const { tab2Adapter } = getState(this);
		if (!tab2Adapter)
			throw new Error(
				'tab2Adapter is not set — cannot verify second tab state',
			);
		const tab2Auth = createWebAuthPage(tab2Adapter);
		await tab2Auth.verifyLoginModalClosed(ELEMENT_TIMEOUT);
	},
);

Then(
	'the user sees the "My Tickets" dropdown at the top right corner of the page on the second tab',
	async function (this: World) {
		const { tab2Adapter } = getState(this);
		if (!tab2Adapter)
			throw new Error(
				'tab2Adapter is not set — cannot verify second tab state',
			);
		const tab2Auth = createWebAuthPage(tab2Adapter);
		await tab2Auth.verifyLoggedIn(ELEMENT_TIMEOUT);
	},
);
