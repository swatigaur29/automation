import { Given, Then, When } from '@cucumber/cucumber';

function manualDashboardFixtureRequired(): never {
	throw new Error(
		'Manual-only resale dashboard scenario requires deterministic active or sold listing fixture setup before automation.',
	);
}

Given(
	'the native user owns one or more active listings',
	manualDashboardFixtureRequired,
);

Given(
	'the native user owns a listing with an optimal price',
	manualDashboardFixtureRequired,
);

Given(
	'the native user owns a listing with a caution-level price',
	manualDashboardFixtureRequired,
);

Given(
	'the native user owns a listing with a warning-level price',
	manualDashboardFixtureRequired,
);

Given('the native user owns a sold listing', manualDashboardFixtureRequired);

When(
	'the native user opens the resale listing dashboard for an active listing',
	manualDashboardFixtureRequired,
);

When(
	'the native user opens the resale listing dashboard for the listing',
	manualDashboardFixtureRequired,
);

When(
	'the native user opens the resale listing dashboard for the sold listing',
	manualDashboardFixtureRequired,
);

When(
	'the native user presses the Edit Price button',
	manualDashboardFixtureRequired,
);

When(
	'the native user presses the Payout Method option',
	manualDashboardFixtureRequired,
);

When('the native user presses the Help option', manualDashboardFixtureRequired);

When(
	'the native user presses the Unlist button',
	manualDashboardFixtureRequired,
);

Then(
	'the native user sees the resale event card',
	manualDashboardFixtureRequired,
);

Then(
	'the native user sees the pricing hero card',
	manualDashboardFixtureRequired,
);

Then(
	'the native user sees the listed tickets section',
	manualDashboardFixtureRequired,
);

Then(
	'the native user sees the hero card show a green gradient',
	manualDashboardFixtureRequired,
);

Then(
	'the native user sees the hero card show the Great Price label',
	manualDashboardFixtureRequired,
);

Then(
	'the native user sees the hero card show a yellow gradient',
	manualDashboardFixtureRequired,
);

Then(
	'the native user sees the hero card show the Consider Adjusting label',
	manualDashboardFixtureRequired,
);

Then(
	'the native user sees the hero card show a red gradient',
	manualDashboardFixtureRequired,
);

Then(
	'the native user sees the hero card show the Price Too High label',
	manualDashboardFixtureRequired,
);

Then(
	'the native user sees the hero card show the payout amount',
	manualDashboardFixtureRequired,
);

Then(
	'the native user sees the hero card show the Sold status',
	manualDashboardFixtureRequired,
);

Then(
	'the native user sees each listed ticket show the section, seat number',
	manualDashboardFixtureRequired,
);

Then(
	'the native user sees each listed ticket show the listing price',
	manualDashboardFixtureRequired,
);

Then(
	'the native user sees the sold tickets section',
	manualDashboardFixtureRequired,
);

Then(
	'the native user sees each sold ticket show the section, seat number',
	manualDashboardFixtureRequired,
);

Then(
	'the native user sees the adjust ticket price screen',
	manualDashboardFixtureRequired,
);

Then(
	'the native user sees the payout method screen',
	manualDashboardFixtureRequired,
);

Then('the native user sees the FAQ screen', manualDashboardFixtureRequired);

Then(
	'the native user sees the unlist survey screen',
	manualDashboardFixtureRequired,
);
