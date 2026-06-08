import { Given, Then, When } from '@cucumber/cucumber';
import { TEST_CREDENTIALS } from '#support/config/test-credentials.config';
import { ensureNative } from '#support/native.utils';
import {
	createEmptyProfileFromNativeCheckout,
	emptyProfileCardEntries,
} from '#support/native-profile.utils';
import type { World } from '#support/world';

type ProfileDetails = {
	name?: string;
	email?: string;
	phone?: string;
};

const DEFAULT_ACCOUNT_WAIT_MS = 10_000;
const LOGGED_OUT_WAIT_MS = 5_000;
const SECOND_MS = 1000;

function accountPage(world: World) {
	return world.getPage(world.platform, 'account');
}

function dialogMessageLines(message: string): string[] {
	return message
		.split('\n')
		.map((line) => line.trim())
		.filter((line) => line.length > 0);
}

function parseProfileDetails(rawDetails: string): ProfileDetails {
	const details: ProfileDetails = {};
	for (const line of rawDetails.split('\n')) {
		const [rawKey, ...rawValue] = line.split(':');
		if (!rawKey || rawValue.length === 0) continue;
		const key = rawKey.trim().toLowerCase();
		const value = rawValue.join(':').trim();
		if (key === 'name') details.name = value;
		if (key === 'email') details.email = value;
		if (key === 'phone') details.phone = value;
	}
	return details;
}

Given(
	'the user opens the account screen',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native profile settings steps');
		await this.getPage('native', 'home').profileTab();
	},
);

Given(
	'the account page renders within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, 'Native profile settings steps');
		await accountPage(this).waitForAccountScreen(timeoutMs);
	},
);

Given(
	'the user authenticates using magic link',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native profile settings steps');
		await this.getPage('native', 'auth').loginButton();
		await this.getPage('native', 'auth').loginAsNewUser(
			TEST_CREDENTIALS.auth.email,
		);
		await this.getPage('native', 'home').profileTab();
	},
);

Given(
	'another user already uses the target email {string}',
	function (this: World, email: string): void {
		ensureNative.call(this, 'Native profile settings steps');
		if (email === TEST_CREDENTIALS.profile.existingEmail) return;
		throw new Error(
			`Expected "${email}" to match NATIVE_PROFILE_EXISTING_EMAIL for the deterministic existing-user fixture.`,
		);
	},
);

When(
	/^the user presses on the "View Profile" link(?: from the account tab)?$/,
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native profile settings steps');
		await accountPage(this).openProfileSettings();
	},
);

Then(
	'the profile screen is visible within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, 'Native profile settings steps');
		await accountPage(this).waitForProfileScreen(timeoutMs);
	},
);

Then(
	'the Name, Phone, and email profile fields appear',
	async function (this: World) {
		ensureNative.call(this, 'Native profile settings steps');
		for (const field of ['Name', 'Phone', 'Email']) {
			await accountPage(this).waitForProfileField(field);
		}
	},
);

Then(
	'the native profile {string} button is visible',
	async function (this: World, buttonLabel: string): Promise<void> {
		ensureNative.call(this, 'Native profile settings steps');
		await accountPage(this).waitForButton(buttonLabel);
	},
);

When(
	'the user updates the following fields:',
	async function (this: World, details: string): Promise<void> {
		ensureNative.call(this, 'Native profile settings steps');
		await accountPage(this).fillProfileForm(parseProfileDetails(details));
	},
);

When(
	'the user adds a saved payment method for native profile setup',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native profile settings steps');
		await this.getPage('native', 'checkout').addCardFromKeyValueMap(
			emptyProfileCardEntries(),
			true,
			true,
		);
	},
);

Given(
	'the native profile Add New Card modal is open',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native profile settings steps');
		await this.getPage('native', 'checkout').clickPaymentMethodSection();
		await this.getPage('native', 'checkout').pressAddNewCardOption();
	},
);

When('the user saves the native profile changes', async function (this: World) {
	ensureNative.call(this, 'Native profile settings steps');
	await accountPage(this).clickButton('Save');
});

Then(
	'the profile page shows the name {string}',
	async function (this: World, name: string): Promise<void> {
		ensureNative.call(this, 'Native profile settings steps');
		await accountPage(this).waitForProfileValue(name);
	},
);

Then(
	'the profile page shows the phone {string}',
	async function (this: World, phone: string): Promise<void> {
		ensureNative.call(this, 'Native profile settings steps');
		await accountPage(this).waitForProfileValue(phone);
	},
);

Then(
	'the profile page shows the email {string}',
	async function (this: World, email: string): Promise<void> {
		ensureNative.call(this, 'Native profile settings steps');
		await accountPage(this).waitForProfileValue(email);
	},
);

Then(
	'an error dialog appears with the message',
	async function (this: World, message: string): Promise<void> {
		ensureNative.call(this, 'Native profile settings steps');
		for (const line of dialogMessageLines(message)) {
			await accountPage(this).waitForDialogText(line);
		}
	},
);

Then(
	'the {string} button appears in the error dialog',
	async function (this: World, label: string): Promise<void> {
		ensureNative.call(this, 'Native profile settings steps');
		await accountPage(this).waitForDialogButton(label);
	},
);

When(
	'the user presses the back arrow',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native profile settings steps');
		await accountPage(this).goBack();
	},
);

Then(
	'the account page is visible within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, 'Native profile settings steps');
		await accountPage(this).waitForAccountScreen(timeoutMs);
	},
);

Then(
	'a confirmation modal appears with the message',
	async function (this: World, message: string): Promise<void> {
		ensureNative.call(this, 'Native profile settings steps');
		for (const line of dialogMessageLines(message)) {
			await accountPage(this).waitForDialogText(line);
		}
	},
);

When(
	'the user requests native account deletion from the profile screen',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native profile settings steps');
		await accountPage(this).clickButton('Request Account Deletion');
	},
);

Then(
	'options {string} and {string} button appear',
	async function (this: World, cancelLabel: string, submitLabel: string) {
		ensureNative.call(this, 'Native profile settings steps');
		await accountPage(this).waitForDialogButton(cancelLabel);
		await accountPage(this).waitForDialogButton(submitLabel);
	},
);

When(
	'the user submits the native profile deletion request',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native profile settings steps');
		await accountPage(this).clickButton('Submit');
	},
);

Then(
	'the {string} screen is visible within {int} seconds',
	async function (this: World, screen: string, seconds: number) {
		ensureNative.call(this, 'Native profile settings steps');
		if (screen !== 'Account') {
			throw new Error(`Unsupported screen assertion: ${screen}`);
		}
		await accountPage(this).waitForAccountScreen(seconds * SECOND_MS);
	},
);

Given(
	'the user is on the native account page',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native profile settings steps');
		await this.getPage('native', 'home').profileTab();
		await accountPage(this).waitForAccountScreen(DEFAULT_ACCOUNT_WAIT_MS);
	},
);

Then(
	'the user goes to the {string} screen within {int} ms',
	async function (this: World, screen: string, timeoutMs: number) {
		ensureNative.call(this, 'Native profile settings steps');
		if (screen !== 'Account') {
			throw new Error(`Unsupported screen assertion: ${screen}`);
		}
		await accountPage(this).waitForAccountScreen(timeoutMs);
	},
);

When(
	'the user signs out from the native account screen',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native profile settings steps');
		await accountPage(this).clickButton('Sign Out');
	},
);

Then(
	'the account section shows {string}',
	async function (this: World, text: string): Promise<void> {
		ensureNative.call(this, 'Native profile settings steps');
		await accountPage(this).waitForProfileValue(text);
	},
);

Given(
	'native profile checkout starts from the Log In entry point',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native profile settings steps');
		await this.getPage('native', 'home').profileTab();
		await this.getPage('native', 'auth').verifyLoginButtonVisible(
			LOGGED_OUT_WAIT_MS,
		);
		await this.getPage('native', 'home').buyTab();
	},
);

Given(
	'the user presses on the account tab',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native profile settings steps');
		await this.getPage('native', 'home').profileTab();
	},
);

Given(
	'the user reaches an empty profile through native checkout',
	{ timeout: 120_000 },
	async function (this: World) {
		await createEmptyProfileFromNativeCheckout(this);
	},
);

Then(
	'the system creates a new empty profile automatically',
	async function (this: World) {
		ensureNative.call(this, 'Native profile settings steps');
		await accountPage(this).waitForProfileValue('View Profile');
	},
);

Then(
	'the account tab shows the placeholder name {string}',
	async function (this: World, placeholder: string): Promise<void> {
		ensureNative.call(this, 'Native profile settings steps');
		await accountPage(this).waitForProfileValue(placeholder);
	},
);

Then(
	"the native profile {string} button isn't enabled",
	async function (this: World, buttonLabel: string): Promise<void> {
		ensureNative.call(this, 'Native profile settings steps');
		await accountPage(this).waitForButtonDisabled(buttonLabel);
	},
);
