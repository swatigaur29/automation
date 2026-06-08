/**
 * @see {@link features/native/account/account-deletion.feature}
 */

import { Given, Then, When } from '@cucumber/cucumber';
import { fetchMessages, waitForEmail } from '#drivers/messaging/email.provider';
import { ensureNative } from '#support/native.utils';
import type { World } from '#support/world';

const AUTH_EMAIL_BASE = 'qa@example.com';
const ACCOUNT_PAGE_TIMEOUT_MS = 10_000;
const EMAIL_WAIT_TIMEOUT_MS = 60_000;
const NO_EMAIL_CONFIRM_WAIT_MS = 5_000;
const STEP_TIMEOUT_BUFFER_MS = 5_000;
const DELETED_ACCOUNT_SETUP_TIMEOUT_MS = 120_000;
const POLL_INTERVAL_MS = 1_000;
const VIEW_PROFILE_TIMEOUT_MS = 2_000;
const CONTEXT = 'native account deletion steps';

const emailCheckStartedAt = new WeakMap<World, number>();
const currentAccountEmail = new WeakMap<World, string>();

function setCurrentAccountEmail(world: World, email: string | undefined): void {
	if (email) currentAccountEmail.set(world, email);
}

function accountEmailForEmailAssertion(world: World): string {
	const email = currentAccountEmail.get(world) ?? world.deletedAccountEmail;
	if (email) return email;

	throw new Error(
		'No native account recipient email is known. Authenticate the native user or create the deleted native account before asserting account deletion email delivery.',
	);
}

function markEmailCheckStart(world: World): number {
	const startedAt = Date.now();
	emailCheckStartedAt.set(world, startedAt);
	return startedAt;
}

function emailCheckStartFor(world: World): number | undefined {
	return emailCheckStartedAt.get(world);
}

async function openNativeAccountPage(world: World): Promise<void> {
	ensureNative.call(world, CONTEXT);
	await world.getPage('native', 'home').profileTab();
	await world
		.getPage('native', 'account')
		.waitForAccountScreen(ACCOUNT_PAGE_TIMEOUT_MS);
}

Given(
	'the user is on the native {string} page',
	async function (this: World, pageName: string): Promise<void> {
		await openNativeAccountPage(this);
		await this.getPage('native', 'account').waitForVisibleText(pageName);
	},
);

Given(
	'the native account deletion user authenticates',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await this.getPage('native', 'home').profileTab();
		await this.getPage('native', 'auth').loginButton();
		setCurrentAccountEmail(
			this,
			await this.getPage('native', 'auth').loginAsNewUserAndReturnEmail(
				AUTH_EMAIL_BASE,
			),
		);
		await openNativeAccountPage(this);
	},
);

Given(
	'the user sees the native account deletion request modal:',
	async function (this: World, docString: string): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await this.getPage('native', 'account').waitForDeletionModal(
			docString.trim(),
		);
	},
);

When(
	'the user submits the native account deletion request',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		markEmailCheckStart(this);
		await this.getPage('native', 'account').confirmDeletion();
	},
);

Then(
	'the user sees the native {string} page',
	async function (this: World, pageName: string): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await this.getPage('native', 'account').waitForVisibleText(pageName);
	},
);

Then(
	'the user sees the native {string} button',
	async function (this: World, buttonLabel: string): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await this.getPage('native', 'account').waitForVisibleText(buttonLabel);
	},
);

When(
	'the user presses the native {string} button',
	async function (this: World, buttonLabel: string): Promise<void> {
		ensureNative.call(this, CONTEXT);
		if (buttonLabel === 'Log In') {
			await this.getPage('native', 'auth').loginButton();
			return;
		}
		if (buttonLabel === 'Request Account Deletion') {
			await this.getPage('native', 'account').clickRequestDeletion();
			return;
		}
		if (buttonLabel === 'Cancel') {
			markEmailCheckStart(this);
		}
		await this.getPage('native', 'account').pressVisibleText(buttonLabel);
	},
);

Then(
	'the native user receives a {string} email',
	{ timeout: EMAIL_WAIT_TIMEOUT_MS + STEP_TIMEOUT_BUFFER_MS },
	async function (this: World, subjectText: string): Promise<void> {
		await waitForEmail(
			{
				onlyAfter: emailCheckStartFor(this),
				subjectIncludes: subjectText,
				to: accountEmailForEmailAssertion(this),
			},
			EMAIL_WAIT_TIMEOUT_MS,
		);
	},
);

Then(
	"the native user doesn't receive a {string} email",
	{ timeout: NO_EMAIL_CONFIRM_WAIT_MS + STEP_TIMEOUT_BUFFER_MS },
	async function (this: World, subjectText: string): Promise<void> {
		const subjectLower = subjectText.toLowerCase();
		const recipientEmail = accountEmailForEmailAssertion(this).toLowerCase();
		const startedAt = emailCheckStartFor(this) ?? Date.now();
		const deadline = Date.now() + NO_EMAIL_CONFIRM_WAIT_MS;
		while (Date.now() < deadline) {
			const messages = await fetchMessages(
				(message) =>
					message.subject.toLowerCase().includes(subjectLower) &&
					message.to.some((addr) =>
						addr.toLowerCase().includes(recipientEmail),
					),
				{ onlyAfterMs: startedAt },
			);
			if (messages.length > 0) {
				throw new Error(
					`Expected no native account email with subject "${subjectText}", but one was received`,
				);
			}
			await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
		}
	},
);

Given(
	'a deleted native the app account exists',
	{ timeout: DELETED_ACCOUNT_SETUP_TIMEOUT_MS },
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await openNativeAccountPage(this);
		await this.getPage('native', 'auth').loginButton();
		this.deletedAccountEmail = await this.getPage(
			'native',
			'auth',
		).loginAsNewUserAndReturnEmail(AUTH_EMAIL_BASE);
		setCurrentAccountEmail(this, this.deletedAccountEmail);
		await openNativeAccountPage(this);
		await this.getPage('native', 'account').clickRequestDeletion();
		await this.getPage('native', 'account').waitForDeletionModal(
			'Confirm Your Request',
		);
		markEmailCheckStart(this);
		await this.getPage('native', 'account').confirmDeletion();
		await waitForEmail(
			{
				onlyAfter: emailCheckStartFor(this),
				subjectIncludes: 'the app - Account Deletion Request Complete',
				to: this.deletedAccountEmail,
			},
			EMAIL_WAIT_TIMEOUT_MS,
		);
	},
);

Given(
	'the user enters the deleted native account email address',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		if (!this.deletedAccountEmail) {
			throw new Error(
				'"a deleted native the app account exists" must run before this step',
			);
		}
		setCurrentAccountEmail(this, this.deletedAccountEmail);
		await this.getPage('native', 'auth').fillEmail(this.deletedAccountEmail);
	},
);

When(
	'the user submits the native email address',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		markEmailCheckStart(this);
		await this.getPage('native', 'auth').submitEmail();
	},
);

Then(
	'the user sees the native {string} section within {int} ms',
	async function (
		this: World,
		sectionName: string,
		timeoutMs: number,
	): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await this.getPage('native', 'account').waitForVisibleText(
			sectionName,
			Math.max(timeoutMs, VIEW_PROFILE_TIMEOUT_MS),
		);
	},
);
