/**
 * @see {@link features/native/checkout/ticket-types.feature}
 */

import { Then, When } from '@cucumber/cucumber';
import { ensureNative } from '#support/native.utils';
import type { World } from '#support/world';

const CONTEXT = 'Native checkout ticket type contact';
const DEFAULT_FIRST_NAME = 'Automation';
const DEFAULT_LAST_NAME = 'QA';

type TicketTypesContactWorld = World & {
	ticketTypesAuthenticatedEmail?: string;
};

const CONTACT_DETAILS_BY_PERSONA = {
	'New User': [DEFAULT_FIRST_NAME, DEFAULT_LAST_NAME],
} as const;

function checkout(world: World) {
	return world.getPage('native', 'checkout');
}

Then(
	'the native user sees the contact information page within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).verifyContactInfoScreen(
			'Contact Information',
			timeoutMs,
		);
	},
);

Then(
	"the native user's contact information matches the authenticated account",
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).verifyContactFieldsPrePopulated();
	},
);

Then(
	'the native user provides contact information for {string}',
	async function (
		this: TicketTypesContactWorld,
		persona: string,
	): Promise<void> {
		ensureNative.call(this, CONTEXT);
		const personaDetails =
			CONTACT_DETAILS_BY_PERSONA[
				persona as keyof typeof CONTACT_DETAILS_BY_PERSONA
			];
		if (!personaDetails) {
			throw new Error(`Unsupported native contact persona: ${persona}`);
		}
		const [firstName, lastName] = personaDetails;
		const emailAddress = this.ticketTypesAuthenticatedEmail;
		if (!emailAddress) {
			throw new Error(
				'Native ticket type authenticated email was not captured',
			);
		}
		await checkout(this).fillContactDetails([
			['First Name', firstName],
			['Last Name', lastName],
			['Email Address', emailAddress],
		]);
	},
);

Then(
	'the native user continues from contact verification',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).pressCheckoutButton('Continue');
	},
);

When(
	/^the native user submits contact verification with missing (.+)$/,
	async function (this: World, _contactDetail: string): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).pressCheckoutButton('Submit');
	},
);

Then(
	'the native user remains on contact verification',
	async function (this: World): Promise<void> {
		ensureNative.call(this, CONTEXT);
		await checkout(this).verifyContactInfoScreen('Contact Information');
	},
);
