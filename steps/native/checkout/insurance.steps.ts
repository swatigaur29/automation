import { Given, Then, When } from '@cucumber/cucumber';
import { parseDocStringToEntries } from '#support/gherkin.utils';
import { ensureNative } from '#support/native.utils';
import type { World } from '#support/world';

const CHECKOUT_PAGE_WAIT_MS = 15_000;
const LISTING_DETAIL_WAIT_MS = 20_000;
const INSURANCE_SECTION_WAIT_MS = 30_000;
const LOGGED_OUT_WAIT_MS = 5_000;

function checkout(world: World) {
	return world.getPage(world.platform, 'checkout');
}

async function selectNativeCheckoutTicket(world: World): Promise<void> {
	await world.getPage('native', 'home').buyTab();
	await world
		.getPage('native', 'listing')
		.selectTicketsForNativeCheckout(world.getPage('native', 'home'));
	await world
		.getPage('native', 'listingDetail')
		.waitForPageLoad(LISTING_DETAIL_WAIT_MS);
	await world.getPage('native', 'listingDetail').navigateToCheckoutScreen();
}

function getDocValue(docString: string, key: string): string {
	return (
		parseDocStringToEntries(docString).find(
			([entryKey]) => entryKey.trim() === key,
		)?.[1] ?? ''
	).trim();
}

function normalizeInsuranceFieldName(field: string): string {
	if (field === 'first_name') {
		return 'First Name';
	}
	if (field === 'last_name') {
		return 'Last Name';
	}
	return field;
}

Given(
	'the native insurance user is authenticated',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native insurance checkout steps');
		await this.getPage('native', 'home').profileTab();
		await this.getPage('native', 'auth').loginButton();
		await this.getPage('native', 'auth').loginAsNewUser('qa@example.com');
	},
);

Given(
	'the native insurance user is unauthenticated',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native insurance checkout steps');
		await this.getPage('native', 'home').profileTab();
		await this.getPage('native', 'auth').verifyLoginButtonVisible(
			LOGGED_OUT_WAIT_MS,
		);
		await this.getPage('native', 'home').buyTab();
	},
);

Given(
	'the native insurance user completed authentication',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native insurance checkout steps');
		await this.getPage('native', 'home').profileTab();
		await this.getPage('native', 'auth').loginButton();
		await this.getPage('native', 'auth').loginAsNewUser('qa@example.com');
	},
);

Given(
	"the native insurance user didn't complete authentication",
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native insurance checkout steps');
		await this.getPage('native', 'home').profileTab();
		await this.getPage('native', 'auth').verifyLoginButtonVisible(
			LOGGED_OUT_WAIT_MS,
		);
		await this.getPage('native', 'home').buyTab();
	},
);

Given(
	'the native user selected a ticket for a USA event',
	{ timeout: 120_000 },
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native insurance checkout steps');
		await selectNativeCheckoutTicket(this);
	},
);

Given(
	'the native user selected a mobile delivery ticket for a USA event',
	{ timeout: 120_000 },
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native insurance checkout steps');
		await selectNativeCheckoutTicket(this);
	},
);

Given(
	'the native checkout page is visible',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native insurance checkout steps');
		await checkout(this).waitForPageLoad(CHECKOUT_PAGE_WAIT_MS);
	},
);

Then(
	'the native Add Ticket Protection section appears within {int} milliseconds with message:',
	async function (
		this: World,
		timeoutMs: number,
		message: string,
	): Promise<void> {
		ensureNative.call(this, 'Native insurance checkout steps');
		await checkout(this).waitForInsuranceSectionWithMessage(
			message.trim(),
			timeoutMs,
		);
	},
);

Then(
	'the native Add Ticket Protection button appears',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native insurance checkout steps');
		await checkout(this).assertAddTicketProtectionButtonReady();
	},
);

Given('the user sees an insurance section', async function (this: World) {
	ensureNative.call(this, 'Native insurance checkout steps');
	await checkout(this).waitForInsuranceSection(INSURANCE_SECTION_WAIT_MS);
});

Then(
	"the native insurance option isn't selected by default",
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native insurance checkout steps');
		await checkout(this).assertInsuranceNotSelectedByDefault();
	},
);

Then(
	'the native insurance amount per ticket appears',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native insurance checkout steps');
		await checkout(this).assertInsuranceAmountPerTicketVisible();
	},
);

Then(
	'the native Learn More link appears',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native insurance checkout steps');
		await checkout(this).assertInsuranceLearnMoreVisible();
	},
);

Then(
	'the native ticket protection modal is visible',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native insurance checkout steps');
		await checkout(this).waitForInsuranceModal();
	},
);

Then(
	'the native user sees ticket protection fields prefilled:',
	async function (this: World, fields: string): Promise<void> {
		ensureNative.call(this, 'Native insurance checkout steps');
		await checkout(this).assertInsuranceFieldsPrePopulated(
			fields
				.split('\n')
				.map((field) => field.trim())
				.filter(Boolean)
				.map((field) => normalizeInsuranceFieldName(field)),
		);
	},
);

Then(
	'the native ticket protection fields are empty:',
	async function (this: World, _fields: string): Promise<void> {
		ensureNative.call(this, 'Native insurance checkout steps');
		await checkout(this).assertInsuranceFieldsEmpty([
			'First Name',
			'Last Name',
			'Postal Code',
		]);
	},
);

When(
	'the native user enters postal code {string}',
	async function (this: World, postalCode: string): Promise<void> {
		ensureNative.call(this, 'Native insurance checkout steps');
		await checkout(this).enterInsurancePostalCode(postalCode);
	},
);

Then(
	'the native user sees insurance amount added to the total',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native insurance checkout steps');
		await checkout(this).assertInsuranceAmountInTotal();
		this.insuranceAmount = await checkout(this).getInsuranceAmountFromTotal();
	},
);

Then(
	"the native user sees insurance amount isn't added to the total amount",
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native insurance checkout steps');
		await checkout(this).assertInsuranceAmountNotInTotal();
	},
);

Given("the user doesn't opt for insurance", async function (this: World) {
	ensureNative.call(this, 'Native insurance checkout steps');
	await checkout(this).chooseNoInsuranceOption();
});

When('the user deselects insurance option', async function (this: World) {
	ensureNative.call(this, 'Native insurance checkout steps');
	await checkout(this).chooseNoInsuranceOption();
});

Then(
	'the user sees insurance amount removed from the total amount',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native insurance checkout steps');
		await checkout(this).assertInsuranceAmountRemoved();
	},
);

When(
	'the native user submits ticket protection details',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native insurance checkout steps');
		await checkout(this).submitInsuranceDetails();
	},
);

When(
	/^the native user completes checkout with (.+) payment option$/,
	{ timeout: 120_000 },
	async function (this: World, paymentMethod: string): Promise<void> {
		ensureNative.call(this, 'Native insurance checkout steps');
		if (paymentMethod !== 'Credit Card') {
			throw new Error(
				`Native insurance checkout automation supports Credit Card in this ticket, not ${paymentMethod}.`,
			);
		}
		await checkout(this).completeCheckoutWithCreditCard();
	},
);

When(
	'the native user selected {string} as payment option',
	async function (this: World, paymentMethod: string): Promise<void> {
		ensureNative.call(this, 'Native insurance checkout steps');
		await checkout(this).choosePaymentOption(paymentMethod);
	},
);

When(
	'the user chooses {word} Pay payment option',
	async function (this: World, walletName: string): Promise<void> {
		ensureNative.call(this, 'Native insurance checkout steps');
		await checkout(this).choosePaymentOption(`${walletName} Pay`);
	},
);

When(
	'the user chooses Affirm Direct payment option',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native insurance checkout steps');
		await checkout(this).choosePaymentOption('Affirm Direct');
	},
);

Then(
	'the user no longer sees the insurance section',
	async function (this: World) {
		ensureNative.call(this, 'Native insurance checkout steps');
		await checkout(this).waitForInsuranceSectionHidden(
			INSURANCE_SECTION_WAIT_MS,
		);
	},
);

Then(
	"the native ticket protection submit button isn't enabled",
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native insurance checkout steps');
		await checkout(this).assertInsuranceSubmitDisabled();
	},
);

Then(
	'the native ticket protection modal closes',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native insurance checkout steps');
		await checkout(this).assertInsuranceModalHidden();
	},
);

Then(
	'the user sees the {string} section with status as pending',
	async function (this: World, sectionName: string): Promise<void> {
		ensureNative.call(this, 'Native insurance checkout steps');
		if (sectionName !== 'Your Purchase Protection') {
			throw new Error(`Unsupported insurance section: ${sectionName}`);
		}
		await checkout(this).assertXCoverBelowTotal();
	},
);

Then(
	'the user sees the insurance section message:',
	async function (this: World, message: string): Promise<void> {
		ensureNative.call(this, 'Native insurance checkout steps');
		await checkout(this).waitForInsurancePendingMessage(message.trim());
	},
);

Then(
	"the user doesn't see the {string} section on the {string} page",
	async function (
		this: World,
		sectionName: string,
		pageName: string,
	): Promise<void> {
		ensureNative.call(this, 'Native insurance checkout steps');
		if (
			sectionName !== 'Your Purchase Protection' ||
			pageName !== 'Order Confirmation'
		) {
			throw new Error(
				`Unsupported section/page assertion: ${sectionName} on ${pageName}`,
			);
		}
		await checkout(this).assertNoInsuranceSectionOnConfirmation();
	},
);

When(
	'the native user enters ticket protection details:',
	async function (this: World, docString: string): Promise<void> {
		ensureNative.call(this, 'Native insurance checkout steps');
		await checkout(this).enterInsuranceUserDetails(
			getDocValue(docString, 'First Name'),
			getDocValue(docString, 'Last Name'),
			getDocValue(docString, 'Postal Code'),
		);
	},
);
