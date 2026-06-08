/**
 * @see {@link features/native/account/account-registration-profile.feature}
 */

import { Given, Then, When } from '@cucumber/cucumber';
import { ensureNative as ensureNativePlatform } from '#support/native.utils';
import type { World } from '#support/world';

const ACCOUNT_REGISTRATION_PROFILE_CONTEXT =
	'Native account registration profile steps';
const ELEMENT_TIMEOUT_MS = 5_000;
const QUICK_VISIBILITY_TIMEOUT_MS = 1_000;
const INVALID_EMAIL_ADDRESS = 'not-an-email';
const NEW_USER_BASE_EMAIL = 'qa+native-profile@example.com';

type RegistrationProfileState = {
	emailAddress: string;
};

const scenarioState = new WeakMap<World, RegistrationProfileState>();

function ensureNative(world: World): void {
	ensureNativePlatform.call(world, ACCOUNT_REGISTRATION_PROFILE_CONTEXT);
}

function accountPage(world: World) {
	return world.getPage('native', 'account');
}

function authPage(world: World) {
	return world.getPage('native', 'auth');
}

function registrationState(world: World): RegistrationProfileState {
	const existing = scenarioState.get(world);
	if (existing) return existing;
	const state = { emailAddress: '' };
	scenarioState.set(world, state);
	return state;
}

function uniqueEmailAddress(): string {
	const [local = 'qa', domain = 'myapp.co'] = NEW_USER_BASE_EMAIL.split('@');
	return `${local}-${Date.now()}@${domain}`;
}

async function openNativeApp(world: World): Promise<void> {
	ensureNative(world);
	if (!world.adapter.launchApp) {
		throw new Error('launchApp not implemented on adapter');
	}
	await world.adapter.launchApp();
}

async function pressNativeButton(
	world: World,
	buttonName: string,
): Promise<void> {
	ensureNative(world);
	if (buttonName === 'Continue') {
		await authPage(world).clickSubmit();
		return;
	}
	if (buttonName === 'Log In') {
		await authPage(world).loginButton();
		return;
	}
	await accountPage(world).clickTicketCardElement(buttonName);
}

async function pressNativeAuthenticationButton(
	world: World,
	buttonName: string,
): Promise<void> {
	if (buttonName !== 'Continue' && buttonName !== 'Log In') {
		throw new Error(`Unsupported authentication button: ${buttonName}`);
	}
	await pressNativeButton(world, buttonName);
}

Given('the native user opens the the app app', async function (this: World) {
	await openNativeApp(this);
});

Given('the user opens the native the app app', async function (this: World) {
	await openNativeApp(this);
});

Given("the user isn't authenticated", async function (this: World) {
	ensureNative(this);
	await this.getPage('native', 'home').profileTab();
	if (
		await accountPage(this).isTicketCardElementVisible(
			'Log In',
			QUICK_VISIBILITY_TIMEOUT_MS,
		)
	) {
		return;
	}
	if (
		await accountPage(this).isTicketCardElementVisible(
			'Sign out',
			QUICK_VISIBILITY_TIMEOUT_MS,
		)
	) {
		await accountPage(this).clickTicketCardElement('Sign out');
		await accountPage(this).waitForTicketCardElement(
			'Log In',
			ELEMENT_TIMEOUT_MS,
		);
		return;
	}
	throw new Error(
		'Could not determine auth state: neither "Log In" nor "Sign out" was visible on the Profile tab',
	);
});

Given('the user is on the Profile tab', async function (this: World) {
	ensureNative(this);
	await this.getPage('native', 'home').profileTab();
});

Given(
	'the user opens deep link {string}',
	async function (this: World, url: string) {
		ensureNative(this);
		if (!this.adapter.goto) {
			throw new Error('adapter does not support goto');
		}
		await this.adapter.goto(url);
	},
);

When(
	'the native user presses the {string} button',
	async function (this: World, buttonName: string) {
		await pressNativeButton(this, buttonName);
	},
);

When(
	'the user chooses the {string} authentication button',
	async function (this: World, buttonName: string) {
		await pressNativeAuthenticationButton(this, buttonName);
	},
);

When('the user enters a new email address', async function (this: World) {
	ensureNative(this);
	const state = registrationState(this);
	state.emailAddress = uniqueEmailAddress();
	await authPage(this).fillEmail(state.emailAddress);
});

When('the user enters an invalid email address', async function (this: World) {
	ensureNative(this);
	await authPage(this).fillEmail(INVALID_EMAIL_ADDRESS);
});

Then(
	'the {string} screen becomes visible within {int} ms',
	async function (this: World, screenName: string, timeoutMs: number) {
		ensureNative(this);
		await accountPage(this).waitForTicketCardElement(screenName, timeoutMs);
	},
);

Then(
	'the {string} button becomes visible within {int} ms',
	async function (this: World, buttonName: string, timeoutMs: number) {
		ensureNative(this);
		await accountPage(this).waitForTicketCardElement(buttonName, timeoutMs);
	},
);

Then(
	'the {string} screen title is {string}',
	async function (this: World, _screenName: string, titleText: string) {
		ensureNative(this);
		await accountPage(this).waitForTicketCardElement(
			titleText,
			ELEMENT_TIMEOUT_MS,
		);
	},
);

Then(
	'the {string} modal becomes visible within {int} ms',
	async function (this: World, modalTitle: string, timeoutMs: number) {
		ensureNative(this);
		await accountPage(this).waitForTicketCardElement(modalTitle, timeoutMs);
	},
);

Then(
	'the share code becomes visible within {int} ms',
	async function (this: World, timeoutMs: number) {
		ensureNative(this);
		await accountPage(this).waitForTicketCardElement('Code', timeoutMs);
	},
);

Then(
	'the ${int} credit becomes visible on the {string} screen within {int} ms',
	async function (
		this: World,
		creditAmount: number,
		screenName: string,
		timeoutMs: number,
	) {
		ensureNative(this);
		await accountPage(this).waitForTicketCardElement(screenName, timeoutMs);
		await accountPage(this).waitForTicketCardElement(
			`$${creditAmount}`,
			timeoutMs,
		);
	},
);

Then(
	'the invalid email error becomes visible within {int} ms',
	async function (this: World, timeoutMs: number) {
		ensureNative(this);
		await authPage(this).verifyEmailValidationError('Invalid email', timeoutMs);
	},
);
