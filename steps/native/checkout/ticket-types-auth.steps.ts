/**
 * @see {@link features/native/checkout/ticket-types.feature}
 */

import { Given } from '@cucumber/cucumber';
import { ensureNative } from '#support/native.utils';
import type { World } from '#support/world';

type TicketTypesAuthWorld = World & {
	ticketTypesAuthenticatedEmail?: string;
};

const CONTEXT = 'Native checkout ticket type authentication';
const UNIQUE_EMAIL_RANDOM_MAX = 1000;
const DEFAULT_AUTH_EMAIL = 'qa@example.com';

Given(
	'the native user completed authentication',
	async function (this: TicketTypesAuthWorld): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await this.getPage('native', 'home').profileTab();
		await this.getPage('native', 'auth').loginButton();
		this.ticketTypesAuthenticatedEmail = await this.getPage(
			'native',
			'auth',
		).loginAsNewUserAndReturnEmail(DEFAULT_AUTH_EMAIL);
	},
);

Given(
	'the native user completed authentication using {string}',
	async function (
		this: TicketTypesAuthWorld,
		emailAddress: string,
	): Promise<void> {
		ensureNative.call(this, CONTEXT);
		const auth = this.getPage('native', 'auth');
		const resolvedEmail = resolveUniqueEmail(emailAddress);
		await this.getPage('native', 'home').profileTab();
		await auth.loginButton();
		this.ticketTypesAuthenticatedEmail =
			await auth.loginAsNewUserAndReturnEmail(resolvedEmail);
	},
);

function resolveUniqueEmail(emailAddress: string): string {
	return emailAddress.replace(
		'<unique_id>',
		`${Date.now()}${Math.floor(Math.random() * UNIQUE_EMAIL_RANDOM_MAX)}`,
	);
}
