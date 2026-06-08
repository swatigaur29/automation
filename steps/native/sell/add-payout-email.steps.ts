import { Given, Then, When } from '@cucumber/cucumber';

function manualPayoutFixtureRequired(): never {
	throw new Error(
		'Manual-only payout email scenario requires deterministic eligible-ticket, payout email, and listing fixture setup before automation.',
	);
}

Given(
	'the native user is on the payout email step of the listing flow',
	manualPayoutFixtureRequired,
);

Given(
	'the native user owns an existing email on file',
	manualPayoutFixtureRequired,
);

Given(
	'the native user owns an existing phone number on file',
	manualPayoutFixtureRequired,
);

When(
	'the native user enters {string} in the PayPal Email input field',
	manualPayoutFixtureRequired,
);

When(
	'the native user presses the email suggestion',
	manualPayoutFixtureRequired,
);

When(
	'the native user opens the account collection screen',
	manualPayoutFixtureRequired,
);

When(
	'the native user enters {string} in the Email input field',
	manualPayoutFixtureRequired,
);

When(
	'the native user enters {string} in the Phone Number input field',
	manualPayoutFixtureRequired,
);

When(
	'the native user presses the Seller Agreement checkbox',
	manualPayoutFixtureRequired,
);

When(
	'the native user enters the required listing information:',
	manualPayoutFixtureRequired,
);

When(
	'the native user presses the List Tickets button',
	manualPayoutFixtureRequired,
);

When(
	"the native user's next listing submission fails",
	manualPayoutFixtureRequired,
);

Then('the native user sees the PayPal logo', manualPayoutFixtureRequired);

Then(
	'the native user sees the PayPal Email input field',
	manualPayoutFixtureRequired,
);

Then(
	/^the native user sees the Continue button (become active|appear disabled)$/,
	manualPayoutFixtureRequired,
);

Then(
	'the native user sees the email suggestion {string}',
	manualPayoutFixtureRequired,
);

Then(
	'the native user sees the PayPal Email input field update to {string}',
	manualPayoutFixtureRequired,
);

Then(
	'the native user sees the Email input field pre-populated with the existing email',
	manualPayoutFixtureRequired,
);

Then(
	'the native user sees the Phone Number input field pre-populated with the existing phone number',
	manualPayoutFixtureRequired,
);

Then(
	'the native user sees the List Tickets button become active',
	manualPayoutFixtureRequired,
);

Then(
	'the native user sees the List Tickets button appear disabled',
	manualPayoutFixtureRequired,
);

Then(
	'the native user sees the listing success alert:',
	manualPayoutFixtureRequired,
);

Then(
	'the native user sees the listing error alert:',
	manualPayoutFixtureRequired,
);
