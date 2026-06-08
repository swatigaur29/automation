/**
 * @see {@link features/web/notifications/sms-opt-in.feature}
 */

import { Given, Then, When } from '@cucumber/cucumber';
import type { NotificationsPage } from '#pages/notifications/notifications.page';
import type { World } from '#support/world';

type ContactDetails = {
	emailAddress?: string;
	phoneNumber?: string;
};

type SmsOptInState = {
	authenticatedEmail?: string;
	profile?: ContactDetails;
};

const ACCOUNT_MENU_TIMEOUT_MS = 30_000;
const PROFILE_SAVE_TIMEOUT_MS = 10_000;

const scenarioState = new WeakMap<World, SmsOptInState>();

function state(world: World): SmsOptInState {
	const existing = scenarioState.get(world);
	if (existing) return existing;
	const current: SmsOptInState = {};
	scenarioState.set(world, current);
	return current;
}

function smsAlertsPage(world: World): NotificationsPage {
	return world.getPage('web', 'notifications');
}

function parseContactDetails(docString: string): ContactDetails {
	const details: ContactDetails = {};
	for (const line of docString.split('\n')) {
		const [rawKey, ...rawValue] = line.split(':');
		if (!rawKey) continue;
		const key = rawKey.trim().toLowerCase();
		const value = rawValue.join(':').trim();
		if (key === 'email address') details.emailAddress = value;
		if (key === 'phone number') details.phoneNumber = value;
	}
	return details;
}

Given(
	'the user signs in for SMS alerts',
	{ timeout: 60_000 },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'home').visit();
		await this.getPage('web', 'home').ensureNoBlockingOverlays();
		const auth = this.getPage('web', 'auth');
		await auth.clickLogInButton();
		await auth.waitForLoginModal();
		state(this).authenticatedEmail = await auth.loginAsNewUserAndReturnEmail(
			'qa.sms-alerts@example.com',
		);
		await auth.waitForAccountMenu(ACCOUNT_MENU_TIMEOUT_MS);
	},
);

Given(
	'the user visits the SMS alerts page at {string}',
	{ timeout: 60_000 },
	async function (this: World, route: string): Promise<void> {
		await smsAlertsPage(this).visit(route);
	},
);

Given(
	'SMS alert subscription is unavailable',
	async function (this: World): Promise<void> {
		await smsAlertsPage(this).prepareSubscriptionUnavailable();
	},
);

Given(
	'the user opens the SMS alerts deep link on mobile web',
	{ timeout: 60_000 },
	async function (this: World): Promise<void> {
		await smsAlertsPage(this).openMobileDeepLink();
	},
);

Given(
	'the SMS alerts deep link includes {string}',
	{ timeout: 60_000 },
	async function (this: World, query: string): Promise<void> {
		await smsAlertsPage(this).addCampaignAttribution(query);
	},
);

Given(
	'the user profile includes:',
	{ timeout: 60_000 },
	async function (this: World, docString: string): Promise<void> {
		const currentState = state(this);
		const profile = parseContactDetails(docString);
		currentState.profile = profile;
		const account = this.getPage('web', 'account');
		await account.navigateToProfileSection();
		await account.fillProfileForm({
			email: profile.emailAddress ?? currentState.authenticatedEmail,
			firstName: 'SMS',
			lastName: 'Alerts',
			phone: profile.phoneNumber,
		});
		await account.clickButton('Save Changes');
		await account.waitForSavedIcon(PROFILE_SAVE_TIMEOUT_MS);
	},
);

When(
	'the user submits SMS alerts contact details:',
	async function (this: World, docString: string): Promise<void> {
		await smsAlertsPage(this).submitContactDetails(
			parseContactDetails(docString),
		);
	},
);

Then(
	'the user sees the SMS alerts heading',
	async function (this: World): Promise<void> {
		await smsAlertsPage(this).seeHeading();
	},
);

Then(
	'the user sees the email input field',
	async function (this: World): Promise<void> {
		await smsAlertsPage(this).seeField('Email Address');
	},
);

Then(
	'the user sees the phone number input field',
	async function (this: World): Promise<void> {
		await smsAlertsPage(this).seeField('Phone Number');
	},
);

Then(
	'the user sees the SMS alerts {string} button',
	async function (this: World, label: string): Promise<void> {
		await smsAlertsPage(this).seeSubmitButton(label);
	},
);

Then(
	'the user sees the email input field within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		await smsAlertsPage(this).seeField('Email Address', timeoutMs);
	},
);

Then(
	'the user sees the phone number input field within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		await smsAlertsPage(this).seeField('Phone Number', timeoutMs);
	},
);

Then(
	'the user sees the inline error message {string} within {int} ms',
	async function (
		this: World,
		message: string,
		timeoutMs: number,
	): Promise<void> {
		await smsAlertsPage(this).seeInlineError(message, timeoutMs);
	},
);

Then(
	'the user remains on the SMS alerts page',
	async function (this: World): Promise<void> {
		await smsAlertsPage(this).waitForRoute();
	},
);

Then(
	'the user sees the SMS alerts success message within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		await smsAlertsPage(this).seeSuccessMessage(timeoutMs);
	},
);

Then(
	'SMS alerts preference appears opted in for {string}',
	async function (this: World, emailAddress: string): Promise<void> {
		await smsAlertsPage(this).assertPreferenceOptedInFor(emailAddress);
	},
);

Then(
	'the user sees the SMS alerts error message within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		await smsAlertsPage(this).seeSubscriptionError(timeoutMs);
	},
);

Then(
	'the user arrives on the SMS alerts page within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		await smsAlertsPage(this).waitForRoute(timeoutMs);
	},
);

Then(
	'the SMS alerts page URL includes {string}',
	function (this: World, fragment: string): void {
		smsAlertsPage(this).assertUrlIncludes(fragment);
	},
);

Then(
	'the user sees {string} input field pre-filled with {string} within {int} ms',
	async function (
		this: World,
		label: string,
		value: string,
		timeoutMs: number,
	): Promise<void> {
		const profile = state(this).profile;
		if (
			profile?.emailAddress === value ||
			profile?.phoneNumber === value ||
			!profile
		) {
			await smsAlertsPage(this).expectFieldValue(label, value, timeoutMs);
			return;
		}
		throw new Error(
			`Profile fixture does not include expected value "${value}".`,
		);
	},
);
