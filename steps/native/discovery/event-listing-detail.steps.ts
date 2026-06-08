import { Given, Then, When } from '@cucumber/cucumber';
import { ensureNative } from '#support/native.utils';
import type { World } from '#support/world';

const LISTING_DETAIL_WAIT_MS = 20_000;
const FIRST_LISTING_INDEX = 0;
const NATIVE_NAVIGATION_STARTED_AT_KEY = Symbol('nativeNavigationStartedAt');

type NativeNavigationWorld = World & {
	[NATIVE_NAVIGATION_STARTED_AT_KEY]?: number;
};

function manualEventListingFixtureRequired(): never {
	throw new Error(
		'Manual-only native event listing scenario requires deterministic listing, inventory, or network fixture setup before automation.',
	);
}

async function openNativeDiscover(this: World): Promise<void> {
	ensureNative.call(this, 'Native event listing detail steps');
	await this.getPage('native', 'home').buyTab();
}

async function openNativeEventListing(this: World): Promise<void> {
	await openNativeDiscover.call(this);
	await this.getPage('native', 'listing').openNativeEventWithAvailableListings(
		this.getPage('native', 'home'),
	);
}

async function openNativeListingDetail(this: World): Promise<void> {
	await openNativeEventListing.call(this);
	await this.getPage('native', 'listing').selectListing(FIRST_LISTING_INDEX);
	await this.getPage('native', 'listingDetail').verifyListingDetailsPage(
		LISTING_DETAIL_WAIT_MS,
	);
}

function markNativeNavigationStart(world: World): void {
	(world as NativeNavigationWorld)[NATIVE_NAVIGATION_STARTED_AT_KEY] =
		Date.now();
}

function getNativeNavigationRemainingTimeout(
	world: World,
	timeoutMs: number,
): number {
	const startedAt = (world as NativeNavigationWorld)[
		NATIVE_NAVIGATION_STARTED_AT_KEY
	];
	if (typeof startedAt !== 'number') return timeoutMs;

	const elapsedMs = Date.now() - startedAt;
	return Math.max(timeoutMs - elapsedMs, 1);
}

Given(
	'the native Discover feed is visible',
	async function (this: World): Promise<void> {
		await openNativeDiscover.call(this);
	},
);

Given(
	'the native user is on an event listing page with available tickets',
	async function (this: World): Promise<void> {
		await openNativeEventListing.call(this);
	},
);

Given(
	'the native user opened a ticket listing detail page',
	async function (this: World): Promise<void> {
		await openNativeListingDetail.call(this);
	},
);

Given(
	'the native user opened an event listing page from Discover',
	manualEventListingFixtureRequired,
);

Given(
	'the native user opens a sold-out event listing page',
	manualEventListingFixtureRequired,
);

Given(
	'the native user opens an event listing page with no available tickets',
	manualEventListingFixtureRequired,
);

Given(
	'the native user is on an event listing page with failure controls',
	manualEventListingFixtureRequired,
);

Given(
	'the native user experiences a listing inventory load failure',
	manualEventListingFixtureRequired,
);

When(
	'the native user chooses an event from the Discover feed',
	async function (this: World): Promise<void> {
		markNativeNavigationStart(this);
		await this.getPage(
			'native',
			'listing',
		).openNativeEventWithAvailableListings(this.getPage('native', 'home'));
	},
);

When(
	'the native user chooses the first available listing',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native event listing detail steps');
		markNativeNavigationStart(this);
		await this.getPage('native', 'listing').selectListing(FIRST_LISTING_INDEX);
	},
);

When(
	'the native user presses back',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native event listing detail steps');
		markNativeNavigationStart(this);
		await this.getPage('native', 'listingDetail').goBack();
	},
);

When(
	'the native user opens list view from the event listing page',
	manualEventListingFixtureRequired,
);

When(
	'the native user presses back from the event listing page',
	manualEventListingFixtureRequired,
);

Then(
	'the native event listing page appears within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, 'Native event listing detail steps');
		await this.getPage('native', 'listing').verifyEventPage(
			getNativeNavigationRemainingTimeout(this, timeoutMs),
		);
	},
);

Then(
	'the native listing detail page appears within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		ensureNative.call(this, 'Native event listing detail steps');
		await this.getPage('native', 'listingDetail').verifyListingDetailsPage(
			getNativeNavigationRemainingTimeout(this, timeoutMs),
		);
	},
);

Then(
	'the native user sees the continue action',
	async function (this: World): Promise<void> {
		ensureNative.call(this, 'Native event listing detail steps');
		await this.getPage('native', 'listingDetail').verifyContinueActionVisible(
			LISTING_DETAIL_WAIT_MS,
		);
	},
);

Then(
	'the native list view appears within {int} ms',
	manualEventListingFixtureRequired,
);

Then(
	'each native visible listing shows a section or row',
	manualEventListingFixtureRequired,
);

Then(
	'each native visible listing shows the available ticket quantity',
	manualEventListingFixtureRequired,
);

Then(
	'each native visible listing shows a price',
	manualEventListingFixtureRequired,
);

Then(
	'the native Discover feed appears within {int} ms',
	manualEventListingFixtureRequired,
);

Then(
	'the previously chosen event remains visible in the feed',
	manualEventListingFixtureRequired,
);

Then(
	'the native user sees the sold-out state',
	manualEventListingFixtureRequired,
);

Then(
	"the native user doesn't see available listings",
	manualEventListingFixtureRequired,
);

Then(
	"the native user doesn't see the continue action",
	manualEventListingFixtureRequired,
);

Then(
	'the native user sees the empty listing state',
	manualEventListingFixtureRequired,
);

Then(
	'the native user sees these event details:',
	manualEventListingFixtureRequired,
);

Then(
	'the native user sees a back action to return to the Discover feed',
	manualEventListingFixtureRequired,
);

Then(
	'the native user sees a recoverable listing error',
	manualEventListingFixtureRequired,
);

Then('the native user sees a retry action', manualEventListingFixtureRequired);
