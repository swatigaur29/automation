import { Given, Then, When } from '@cucumber/cucumber';

function manualSellFeedFixtureRequired(): never {
	throw new Error(
		'Manual-only sell feed scenario requires deterministic listing, auth, or network fixture setup before automation.',
	);
}

Given('the native user owns no active listings', manualSellFeedFixtureRequired);

Given(
	"the native user didn't complete authentication",
	manualSellFeedFixtureRequired,
);

Given(
	'the native user owns one or more past listings',
	manualSellFeedFixtureRequired,
);

Given(
	'the native eligible tickets sheet is open from the sell feed',
	manualSellFeedFixtureRequired,
);

Given(
	'the native network connection becomes unavailable',
	manualSellFeedFixtureRequired,
);

When(
	'the native user presses the Add Tickets button without authentication',
	manualSellFeedFixtureRequired,
);

When('the native user presses the History tab', manualSellFeedFixtureRequired);

When(
	'the native user presses the Active Listings tab',
	manualSellFeedFixtureRequired,
);

When(
	'the native user presses an active listing tile',
	manualSellFeedFixtureRequired,
);

When(
	'the native user chooses an eligible ticket from the bottom sheet',
	manualSellFeedFixtureRequired,
);

When(
	'the native user performs a pull-to-refresh gesture on the sell feed',
	manualSellFeedFixtureRequired,
);

When(
	'the native user swipes left on the onboarding carousel',
	manualSellFeedFixtureRequired,
);

When(
	'the native network connection becomes available',
	manualSellFeedFixtureRequired,
);

When('the native user presses the Retry button', manualSellFeedFixtureRequired);

When(
	'the native user completes authentication from the sell feed',
	manualSellFeedFixtureRequired,
);

Then(
	'the native user sees the sell feed empty state',
	manualSellFeedFixtureRequired,
);

Then(
	'the native user sees the onboarding carousel',
	manualSellFeedFixtureRequired,
);

Then('the native user sees the Log In prompt', manualSellFeedFixtureRequired);

Then(
	'the native user sees each active listing tile show the event name',
	manualSellFeedFixtureRequired,
);

Then(
	'the native user sees each active listing tile show the seat range',
	manualSellFeedFixtureRequired,
);

Then(
	'the native user sees each active listing tile show the listing status',
	manualSellFeedFixtureRequired,
);

Then(
	'the native user sees the history listings section',
	manualSellFeedFixtureRequired,
);

Then(
	'the native user sees the active listings section',
	manualSellFeedFixtureRequired,
);

Then('the native user sees past listing tiles', manualSellFeedFixtureRequired);

Then(
	'the native user sees each past listing tile show the event name',
	manualSellFeedFixtureRequired,
);

Then(
	'the native user sees each past listing tile show the final status',
	manualSellFeedFixtureRequired,
);

Then(
	'the native user sees the list tickets screen',
	manualSellFeedFixtureRequired,
);

Then(
	'the native user sees the listing data refresh',
	manualSellFeedFixtureRequired,
);

Then(
	'the native user sees the Add Tickets button',
	manualSellFeedFixtureRequired,
);

Then(
	'the native user sees the next onboarding page',
	manualSellFeedFixtureRequired,
);

Then(
	'the native user sees the sell feed error state',
	manualSellFeedFixtureRequired,
);

Then('the native user sees the Retry button', manualSellFeedFixtureRequired);

Then(
	"the native user sees the sell feed update with the authenticated user's listings",
	manualSellFeedFixtureRequired,
);
