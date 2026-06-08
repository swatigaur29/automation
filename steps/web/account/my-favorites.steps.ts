/**
 * @see {@link features/web/account/my-favorites.feature}
 */
// cspell:words favorited unfavorites

import { Given, Then, When } from '@cucumber/cucumber';
import type { World } from '#support/world';

const DEFAULT_TIMEOUT_MS = 10_000;
const NEW_ACCOUNT_EMAIL = 'qa@example.com';

type FavoriteKind = 'event' | 'performer' | 'venue';

Given(
	'the user signs in for favorites testing',
	{ timeout: 45_000 },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'auth').loginAsNewUserAndReturnEmail(
			NEW_ACCOUNT_EMAIL,
		);
		await this.getPage('web', 'auth').waitForAccountMenu(DEFAULT_TIMEOUT_MS);
	},
);

Given(
	'the user opens the home page',
	{ timeout: 30_000 },
	async function (this: World): Promise<void> {
		await this.getPage('web', 'account').navigateToHomePage();
	},
);

Given(
	'the user previously favorited an event',
	async function (this: World): Promise<void> {
		await favoriteItem(this, 'event');
	},
);

Given(
	'the user previously favorited at least one event',
	async function (this: World): Promise<void> {
		await favoriteItem(this, 'event');
	},
);

Given(
	'the user previously favorited exactly one event',
	async function (this: World): Promise<void> {
		await favoriteItem(this, 'event');
	},
);

Given(
	'the user previously favorited a performer',
	async function (this: World): Promise<void> {
		await favoriteItem(this, 'performer');
	},
);

Given(
	'the user previously favorited at least one performer',
	async function (this: World): Promise<void> {
		await favoriteItem(this, 'performer');
	},
);

Given(
	'the user previously favorited exactly one performer',
	async function (this: World): Promise<void> {
		await favoriteItem(this, 'performer');
	},
);

Given(
	'the user previously favorited a venue',
	async function (this: World): Promise<void> {
		await favoriteItem(this, 'venue');
	},
);

Given(
	'the user previously favorited at least one venue',
	async function (this: World): Promise<void> {
		await favoriteItem(this, 'venue');
	},
);

Given(
	'the user previously favorited exactly one venue',
	async function (this: World): Promise<void> {
		await favoriteItem(this, 'venue');
	},
);

Given(
	'the user previously favorited at least one item',
	async function (this: World): Promise<void> {
		await favoriteItem(this, 'event');
	},
);

Given(
	'the user previously favorited at least one performer or venue',
	async function (this: World): Promise<void> {
		await favoriteItem(this, 'performer');
	},
);

Given(
	/^the user holds no favorited (?:items|events|performers|venues)$/,
	function (): void {
		// The Background signs in with a unique new account, so no favorites exist yet.
	},
);

Given(
	'the user is on that performer listing page',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'auth').visitFavoritesLoginPerformerPage();
	},
);

Given(
	'the user is on the My Favorites page',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'account').navigateToMyFavoritesPage();
		await this.getPage('web', 'account').waitForMyFavoritesPage(
			DEFAULT_TIMEOUT_MS,
		);
	},
);

Given(
	/^the user is on the (Events|Performers|Venues) tab$/,
	async function (this: World, tabName: string): Promise<void> {
		await this.getPage('web', 'account').clickMyFavoritesTab(tabName);
		await this.getPage('web', 'account').waitForMyFavoritesTabActive(
			tabName,
			DEFAULT_TIMEOUT_MS,
		);
	},
);

When(
	'the user presses the heart icon on the seeded Top Artists performer card',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'auth').pressTopArtistsFavoriteButton();
	},
);

When(
	'the user presses the filled heart icon in the performer header',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'auth').pressHeaderFavoriteButton();
	},
);

When(
	/^the user presses the "(Events|Performers|Venues)" tab$/,
	async function (this: World, tabName: string): Promise<void> {
		await this.getPage('web', 'account').clickMyFavoritesTab(tabName);
	},
);

When(
	'the user presses the "SEE ALL" link in the "Your Favorites" section',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'account').clickMyFavoritesSectionLink(
			'Your Favorites',
		);
	},
);

When(
	'the user presses the empty state call-to-action',
	async function (this: World): Promise<void> {
		await this.getPage(
			'web',
			'account',
		).clickMyFavoritesEmptyStateCallToAction();
	},
);

When(
	'the user presses the favorited event card in the "Your Favorites" section',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'account').clickMyFavoritesSectionLink(
			'Your Favorites',
		);
	},
);

When(
	/^the user presses the favorited (event|performer|venue) card$/,
	async function (this: World, kind: FavoriteKind): Promise<void> {
		await this.getPage('web', 'account').clickFavoritedCard(kind);
	},
);

When(
	/^the user presses the filled heart icon on (?:an?|the) (event|performer|venue) card$/,
	async function (this: World, kind: FavoriteKind): Promise<void> {
		await this.getPage('web', 'account').clickFilledFavoriteCardButton(kind);
	},
);

Then(
	'the heart icon in the performer header appears unfilled',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'auth').waitForHeaderFavoriteUnfilled(
			DEFAULT_TIMEOUT_MS,
		);
	},
);

Then(
	"the heart icon isn't visible in the event detail header",
	async function (this: World): Promise<void> {
		await this.getPage('web', 'auth').waitForHeaderFavoriteHidden(
			DEFAULT_TIMEOUT_MS,
		);
	},
);

Then(
	'the My Favorites home heading {string} is visible',
	async function (this: World, headingText: string): Promise<void> {
		await this.getPage('web', 'account').waitForHeadingVisible(
			headingText,
			DEFAULT_TIMEOUT_MS,
		);
	},
);

Then(
	"the My Favorites home heading {string} isn't visible",
	async function (this: World, headingText: string): Promise<void> {
		await this.getPage('web', 'account').waitForHeadingHidden(
			headingText,
			DEFAULT_TIMEOUT_MS,
		);
	},
);

Then(
	/^the "(Events|Performers|Venues)" tab is visible$/,
	async function (this: World, tabName: string): Promise<void> {
		await this.getPage('web', 'account').waitForMyFavoritesTabVisible(
			tabName,
			DEFAULT_TIMEOUT_MS,
		);
	},
);

Then('the "Events" tab is active', async function (this: World): Promise<void> {
	await this.getPage('web', 'account').waitForMyFavoritesTabActive(
		'Events',
		DEFAULT_TIMEOUT_MS,
	);
});

Then(
	'the page title includes {string}',
	async function (this: World, expectedTitle: string): Promise<void> {
		await this.getPage('web', 'account').waitForPageTitleIncludes(
			expectedTitle,
		);
	},
);

Then(
	'the user sees the message {string}',
	async function (this: World, message: string): Promise<void> {
		await this.getPage('web', 'account').waitForMyFavoritesMessage(
			message,
			DEFAULT_TIMEOUT_MS,
		);
	},
);

Then(
	/^the "Your Favorites" section shows at least one card matching the favorited (event|performer)$/,
	async function (this: World): Promise<void> {
		await this.getPage('web', 'account').waitForMyFavoritesSectionCard(
			'Your Favorites',
			DEFAULT_TIMEOUT_MS,
		);
	},
);

Then(
	/^at least one (event|performer|venue) card appears in the (Events|Performers|Venues) tab$/,
	async function (this: World, kind: FavoriteKind): Promise<void> {
		await this.getPage('web', 'account').waitForMyFavoritesCard(
			kind,
			DEFAULT_TIMEOUT_MS,
		);
	},
);

Then(
	'each event card shows a thumbnail, event name, date, venue, and get-in price',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'account').waitForMyFavoritesCardDetail('Get-in');
	},
);

Then(
	'each performer card shows a thumbnail, performer name, and total number of events',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'account').waitForMyFavoritesCardDetail('events');
	},
);

Then(
	'each venue card shows a thumbnail, venue name, and venue location',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'account').waitForMyFavoritesCard('venue');
	},
);

Then(
	/^the (event|performer|venue) card disappears from the (Events|Performers|Venues) tab$/,
	async function (this: World, kind: FavoriteKind): Promise<void> {
		await this.getPage('web', 'account').waitForMyFavoritesCardHidden(
			kind,
			DEFAULT_TIMEOUT_MS,
		);
	},
);

Then(
	'the user arrives at the home page',
	async function (this: World): Promise<void> {
		await this.getPage('web', 'account').waitForHomePage(DEFAULT_TIMEOUT_MS);
	},
);

Then(
	'the user arrives at the performer listing page',
	async function (this: World): Promise<void> {
		await this.adapter.waitForURL?.(/\/performers\//, DEFAULT_TIMEOUT_MS);
	},
);

Then(
	'the user arrives at the venue listing page',
	async function (this: World): Promise<void> {
		await this.adapter.waitForURL?.(/\/venues\//, DEFAULT_TIMEOUT_MS);
	},
);

async function favoriteItem(world: World, kind: FavoriteKind): Promise<void> {
	if (kind === 'event') {
		await world.getPage('web', 'account').navigateToHomePage();
		await world.getPage('web', 'auth').pressPopularEventsFavoriteButton();
		return;
	}

	if (kind === 'performer') {
		await world.getPage('web', 'auth').visitFavoritesLoginPerformerPage();
		await world.getPage('web', 'auth').pressHeaderFavoriteButton();
		return;
	}

	await world.getPage('web', 'auth').visitFavoritesLoginVenuePage();
	await world.getPage('web', 'auth').pressHeaderFavoriteButton();
}
