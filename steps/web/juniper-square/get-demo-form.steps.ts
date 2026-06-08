/**
 * @see {@link features/web/juniper-square/get-demo-form.feature}
 */

import { type DataTable, Given, Then, When } from '@cucumber/cucumber';
import type { JuniperSquarePage } from '#pages/juniper-square/juniper-square.page';
import { parseDataTableAsKeyValuePairs } from '#support/gherkin.utils';
import type { World } from '#support/world';

// Steps also defined in other files (inherited globally — do NOT redefine here):
// - "the user uses a mobile web viewport" → steps/web/marketing/picks-page.steps.ts:115
//
// Step phrases below intentionally include "Juniper Square" in their wording to
// avoid collisions with similarly named steps in other feature areas:
// - "the user sees the {string} Juniper Square page heading"
//   (vs static-marketing-blog.steps.ts:26 "the user sees the {string} page heading")
// - "the current Juniper Square URL path ends with {string}"
//   (the static-marketing-blog file owns "starts with"; "ends with" is unique here)
// - "the Juniper Square page avoids horizontal scrolling"
//   (vs static-marketing-blog.steps.ts:130 "the page avoids horizontal scrolling")

const AUM_TIER_COUNT = 5;

function getJuniperSquarePage(world: World): JuniperSquarePage {
	return world.getPage('web', 'juniperSquare');
}

// Navigation steps

Given(
	'the user opens the Juniper Square Learn More page',
	{ timeout: 60_000 },
	async function (this: World): Promise<void> {
		await getJuniperSquarePage(this).visitLearnMore();
	},
);

Given(
	'the user opens the Juniper Square home page',
	{ timeout: 60_000 },
	async function (this: World): Promise<void> {
		await getJuniperSquarePage(this).visitHomePage();
	},
);

When(
	'the user opens the header "Get a demo" link',
	async function (this: World): Promise<void> {
		await getJuniperSquarePage(this).openHeaderGetDemoLink();
	},
);

// Page heading and form visibility

Then(
	'the user sees the {string} Juniper Square page heading',
	async function (this: World, text: string): Promise<void> {
		await getJuniperSquarePage(this).seePageHeading(text);
	},
);

Then(
	'the user sees the demo request form rendered on the page',
	async function (this: World): Promise<void> {
		await getJuniperSquarePage(this).seeDemoFormRendered();
	},
);

Then(
	'the user sees the Submit control below the consent toggle',
	async function (this: World): Promise<void> {
		await getJuniperSquarePage(this).seeSubmitBelowConsent();
	},
);

// Required input fields

Then(
	'the user sees a required {string} entry',
	async function (this: World, label: string): Promise<void> {
		await getJuniperSquarePage(this).seeRequiredInput(label);
	},
);

// Required picker fields

Then(
	'the user sees a required {string} picker with a {string} default choice',
	async function (
		this: World,
		label: string,
		defaultChoice: string,
	): Promise<void> {
		await getJuniperSquarePage(this).seeRequiredPicker(label, defaultChoice);
	},
);

Then(
	'the user sees a required {string} picker offering:',
	async function (this: World, label: string, table: DataTable): Promise<void> {
		const options = table
			.rows()
			.map((row) => row[0]?.trim() ?? '')
			.filter(Boolean);
		await getJuniperSquarePage(this).seePickerOptions(label, options);
	},
);

Then(
	'the user sees a required {string} picker offering five AUM tier choices',
	async function (this: World, label: string): Promise<void> {
		await getJuniperSquarePage(this).seePickerOptionCount(
			label,
			AUM_TIER_COUNT,
		);
	},
);

// Consent and privacy

Then(
	'the user sees a marketing consent toggle that starts unchecked',
	async function (this: World): Promise<void> {
		await getJuniperSquarePage(this).seeConsentToggleUnchecked();
	},
);

Then(
	'the user sees the legal notice referencing the Juniper Square Privacy Policy',
	async function (this: World): Promise<void> {
		await getJuniperSquarePage(this).seePrivacyNotice();
	},
);

Then(
	'the user sees the consent label {string}',
	async function (this: World, text: string): Promise<void> {
		await getJuniperSquarePage(this).seeConsentLabel(text);
	},
);

// Form interaction

When(
	'the user fills in {string} with {string}',
	async function (this: World, label: string, value: string): Promise<void> {
		await getJuniperSquarePage(this).fillInput(label, value);
	},
);

When(
	'the user fills in the demo request form with:',
	async function (this: World, table: DataTable): Promise<void> {
		const entries = parseDataTableAsKeyValuePairs(table);
		const entriesRecord = Object.fromEntries(entries);
		await getJuniperSquarePage(this).fillForm(entriesRecord);
	},
);

When(
	'the user accepts the marketing consent toggle',
	async function (this: World): Promise<void> {
		await getJuniperSquarePage(this).acceptConsentToggle();
	},
);

When(
	'the user intercepts the demo-form network submission to avoid creating a real lead',
	async function (this: World): Promise<void> {
		await getJuniperSquarePage(this).interceptNetworkSubmission();
	},
);

When(
	'the user submits the demo request form',
	async function (this: World): Promise<void> {
		await getJuniperSquarePage(this).submitForm();
	},
);

When(
	'the user submits the demo request form without filling any entry',
	async function (this: World): Promise<void> {
		await getJuniperSquarePage(this).submitForm();
	},
);

// Error visibility

Then(
	'the user sees an inline error {string} under {string}',
	async function (
		this: World,
		message: string,
		fieldLabel: string,
	): Promise<void> {
		await getJuniperSquarePage(this).seeInlineError(message, fieldLabel);
	},
);

Then(
	'the user sees inline errors next to each required entry',
	async function (this: World): Promise<void> {
		await getJuniperSquarePage(this).seeInlineErrorsForAllRequiredFields();
	},
);

Then(
	'the user sees the demo request form remain visible',
	async function (this: World): Promise<void> {
		await getJuniperSquarePage(this).seeDemoFormVisible();
	},
);

// Success message and form replacement

Then(
	'the user sees a success message ending with {string}',
	async function (this: World, suffix: string): Promise<void> {
		await getJuniperSquarePage(this).seeSuccessMessageEndingWith(suffix);
	},
);

Then(
	'the user sees a {string} link pointing to the resources page',
	async function (this: World, linkText: string): Promise<void> {
		await getJuniperSquarePage(this).seeResourcesLink(linkText);
	},
);

Then(
	'the user sees the demo request form replaced by the success message',
	async function (this: World): Promise<void> {
		await getJuniperSquarePage(this).seeDemoFormReplaced();
	},
);

// URL and layout assertions

Then(
	'the current Juniper Square URL path ends with {string}',
	async function (this: World, suffix: string): Promise<void> {
		await getJuniperSquarePage(this).seeCurrentUrlPathEndsWith(suffix);
	},
);

Then(
	'the user sees the demo request form stacked in one column',
	async function (this: World): Promise<void> {
		await getJuniperSquarePage(this).seeDemoFormStackedInOneColumn();
	},
);

Then(
	'the Juniper Square page avoids horizontal scrolling',
	async function (this: World): Promise<void> {
		await getJuniperSquarePage(this).seeNoHorizontalScrolling();
	},
);
