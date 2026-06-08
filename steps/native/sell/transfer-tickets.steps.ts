import { Given, Then, When } from '@cucumber/cucumber';

function manualTransferFixtureRequired(): never {
	throw new Error(
		'Manual-only transfer scenario requires deterministic sold-listing transfer fixture setup before automation.',
	);
}

Given(
	'the native user owns a sold listing that requires transfer',
	manualTransferFixtureRequired,
);

Given(
	'the native user owns a sold listing with multiple seats that requires transfer',
	manualTransferFixtureRequired,
);

When(
	'the native user opens the transfer tickets screen',
	manualTransferFixtureRequired,
);

When(
	'the native user presses the Copy button next to the buyer email',
	manualTransferFixtureRequired,
);

When(
	'the native user enters {string} in the Transfer URL input field',
	manualTransferFixtureRequired,
);

When(
	'the native user enters a valid transfer URL for each seat',
	manualTransferFixtureRequired,
);

When(
	'the native user presses the Remove button on the transfer URL',
	manualTransferFixtureRequired,
);

When(
	'the native user presses the transfer agreement checkbox',
	manualTransferFixtureRequired,
);

When(
	'the native user presses the Submit Transfer button',
	manualTransferFixtureRequired,
);

When(
	'the native user presses the Need Help button',
	manualTransferFixtureRequired,
);

When(
	'the native transfer service becomes unavailable',
	manualTransferFixtureRequired,
);

Then(
	'the native user sees the transfer event card',
	manualTransferFixtureRequired,
);

Then('the native user sees the buyer name', manualTransferFixtureRequired);

Then('the native user sees the buyer email', manualTransferFixtureRequired);

Then(
	'the native user sees the buyer name visible',
	manualTransferFixtureRequired,
);

Then(
	'the native user sees the buyer email visible',
	manualTransferFixtureRequired,
);

Then(
	'the native user sees the Copy button next to the buyer email',
	manualTransferFixtureRequired,
);

Then(
	'the native user sees the clipboard message',
	manualTransferFixtureRequired,
);

Then('the transfer URL passes', manualTransferFixtureRequired);

Then(
	'the inline error message {string} is visible',
	manualTransferFixtureRequired,
);

Then(
	'the native user sees a transfer URL field for each seat',
	manualTransferFixtureRequired,
);

Then(
	'each transfer URL field shows the entered URL',
	manualTransferFixtureRequired,
);

Then('the transfer URL field clears', manualTransferFixtureRequired);

Then(
	'the native user sees the success message:',
	manualTransferFixtureRequired,
);

Then('the native user sees the success message', manualTransferFixtureRequired);

Then(
	'the native user sees the resale listing dashboard screen',
	manualTransferFixtureRequired,
);

Then('the native user sees the help screen', manualTransferFixtureRequired);

Then('the native user sees the error alert:', manualTransferFixtureRequired);
