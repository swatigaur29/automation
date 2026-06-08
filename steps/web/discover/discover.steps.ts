/**
 * @see {@link features/web/discover/discover.feature}
 */

// cspell:words the app Byrne
// Steps also used in this feature but implemented in other files:
// - "the user is on the home page" → steps/web/discover/metro-selection.steps.ts
// - "the user presses the metro dropdown" → steps/web/discover/metro-selection.steps.ts

import { Before, type DataTable, Given, Then, When } from '@cucumber/cucumber';
import { createWebHomePage } from '#pages/home/home.factories';
import type { ActionResult } from '#pages/home/home.page';
import type { World } from '#support/world';

function assertSuccess(result: ActionResult): void {
	if (!result.success) throw new Error(result.error);
}

async function runStep(
	stepName: string,
	fn: () => Promise<void>,
): Promise<void> {
	try {
		await fn();
	} catch (err) {
		throw new Error(
			`Step "${stepName}" failed: ${err instanceof Error ? err.message : String(err)}`,
		);
	}
}

function tableColumnValues(dataTable: DataTable, columnIndex = 0): string[] {
	return dataTable
		.rows()
		.map((row) => row[columnIndex]?.trim() ?? '')
		.filter(Boolean);
}

Before(async function (this: World): Promise<void> {
	if (!this.adapter) {
		await this.init();
	}
	this.setPage('web', 'home', createWebHomePage(this.adapter));
});

// ─── Background ──────────────────────────────────────────────────────────────

Given(
	'the user opens the the app Web application',
	{ timeout: 60_000 },
	async function (this: World): Promise<void> {
		await runStep('the user opens the the app Web application', async () => {
			const homePage = this.getPage('web', 'home');
			assertSuccess(await homePage.visit());
			await homePage.dismissBlockingModalIfPresent();
		});
	},
);

// ─── Home page renders ───────────────────────────────────────────────────────

When(
	'the user visits the home page',
	{ timeout: 60_000 },
	async function (this: World): Promise<void> {
		await runStep('the user visits the home page', async () => {
			const homePage = this.getPage('web', 'home');
			assertSuccess(await homePage.visit());
			await homePage.dismissBlockingModalIfPresent();
		});
	},
);

Then(
	'the page title includes {string} within {int} ms',
	async function (this: World, text: string, ms: number): Promise<void> {
		await runStep(
			`the page title includes "${text}" within ${ms} ms`,
			async () => {
				const result = await this.getPage(
					'web',
					'home',
				).verifyPageTitleIncludes(text, ms);
				assertSuccess(result);
			},
		);
	},
);

Then(
	'the the app logo is visible',
	async function (this: World): Promise<void> {
		await runStep('the the app logo is visible', async () => {
			const result = await this.getPage('web', 'home').verifyLogoVisible();
			assertSuccess(result);
		});
	},
);

Then(
	'the {string} button is visible',
	async function (this: World, label: string): Promise<void> {
		await runStep(`the "${label}" button is visible`, async () => {
			let result: ActionResult;
			if (label === 'Log In') {
				result = await this.getPage('web', 'home').verifyLoginButtonVisible();
			} else {
				result = await this.getPage('web', 'home').verifyCarouselButtonVisible(
					label,
				);
			}
			assertSuccess(result);
		});
	},
);

Then(
	'the main navigation menu is visible',
	async function (this: World): Promise<void> {
		await runStep('the main navigation menu is visible', async () => {
			const result = await this.getPage(
				'web',
				'home',
			).verifyMainNavMenuVisible();
			assertSuccess(result);
		});
	},
);

Then(
	'the search box with placeholder {string} is visible',
	async function (this: World, placeholder: string): Promise<void> {
		await runStep(
			`the search box with placeholder "${placeholder}" is visible`,
			async () => {
				const result = await this.getPage('web', 'home').verifySearchBoxVisible(
					placeholder,
				);
				assertSuccess(result);
			},
		);
	},
);

Then(
	'the heading {string} is visible',
	async function (this: World, text: string): Promise<void> {
		await runStep(`the heading "${text}" is visible`, async () => {
			const result = await this.getPage('web', 'home').verifyHeadingVisible(
				text,
			);
			assertSuccess(result);
		});
	},
);

Then(
	'the text {string} is visible',
	async function (this: World, text: string): Promise<void> {
		await runStep(`the text "${text}" is visible`, async () => {
			const result = await this.getPage('web', 'home').verifyTextVisible(text);
			assertSuccess(result);
		});
	},
);

Then(
	'the metro selector dropdown is visible',
	async function (this: World): Promise<void> {
		await runStep('the metro selector dropdown is visible', async () => {
			const result = await this.getPage(
				'web',
				'home',
			).verifyMetroSelectorDropdownVisible();
			assertSuccess(result);
		});
	},
);

Then(
	'the the app Guarantee icon is visible',
	async function (this: World): Promise<void> {
		await runStep('the the app Guarantee icon is visible', async () => {
			const result = await this.getPage(
				'web',
				'home',
			).verifyGuaranteeIconVisible();
			assertSuccess(result);
		});
	},
);

Then(
	'the hamburger menu button is visible',
	async function (this: World): Promise<void> {
		await runStep('the hamburger menu button is visible', async () => {
			const result = await this.getPage(
				'web',
				'home',
			).verifyHamburgerMenuVisible();
			assertSuccess(result);
		});
	},
);

// ─── Navigation ──────────────────────────────────────────────────────────────

When(
	'the user presses the hamburger menu button',
	async function (this: World): Promise<void> {
		await runStep('the user presses the hamburger menu button', async () => {
			const result = await this.getPage(
				'web',
				'home',
			).pressHamburgerMenuButton();
			assertSuccess(result);
		});
	},
);

Then(
	'the navigation menu includes the following items:',
	async function (this: World, dataTable: DataTable): Promise<void> {
		await runStep(
			'the navigation menu includes the following items',
			async () => {
				const items = tableColumnValues(dataTable);
				const result = await this.getPage('web', 'home').verifyNavMenuItems(
					items,
				);
				assertSuccess(result);
			},
		);
	},
);

When(
	'the user presses the {string} nav button',
	async function (this: World, label: string): Promise<void> {
		await runStep(`the user presses the "${label}" nav button`, async () => {
			const result = await this.getPage('web', 'home').pressNavItem(label);
			assertSuccess(result);
		});
	},
);

Then(
	'the user sees the {string} sub navigation menu items',
	async function (this: World, label: string): Promise<void> {
		await runStep(
			`the user sees the "${label}" sub navigation menu items`,
			async () => {
				const result = await this.getPage('web', 'home').verifyNavSubMenuItems(
					label,
				);
				assertSuccess(result);
			},
		);
	},
);

When(
	'the user presses the {string} button in the main navigation menu',
	async function (this: World, label: string): Promise<void> {
		await runStep(
			`the user presses the "${label}" button in the main navigation menu`,
			async () => {
				const result = await this.getPage('web', 'home').pressNavItemInMainMenu(
					label,
				);
				assertSuccess(result);
			},
		);
	},
);

When(
	'the user chooses the {string} option from the list',
	{ timeout: 60_000 },
	async function (this: World, option: string): Promise<void> {
		await runStep(
			`the user chooses the "${option}" option from the list`,
			async () => {
				const result = await this.getPage('web', 'home').chooseOptionFromList(
					option,
				);
				assertSuccess(result);
			},
		);
	},
);

Then(
	'the user arrives at the {string} page for {string}',
	{ timeout: 60_000 },
	async function (
		this: World,
		pageType: string,
		option: string,
	): Promise<void> {
		await runStep(
			`the user arrives at the "${pageType}" page for "${option}"`,
			() => {
				const result = this.getPage('web', 'home').verifyPageForOption(
					pageType,
					option,
				);
				assertSuccess(result);
				return Promise.resolve();
			},
		);
	},
);

Then(
	'the page heading includes {string}',
	{ timeout: 60_000 },
	async function (this: World, text: string): Promise<void> {
		await runStep(`the page heading includes "${text}"`, async () => {
			const result = await this.getPage(
				'web',
				'home',
			).verifyPageHeadingIncludes(text);
			assertSuccess(result);
		});
	},
);

// ─── Section / card checks ───────────────────────────────────────────────────

Then(
	'the metro selector button is visible',
	async function (this: World): Promise<void> {
		await runStep('the metro selector button is visible', async () => {
			const result = await this.getPage(
				'web',
				'home',
			).verifyMetroSelectorButtonVisible();
			assertSuccess(result);
		});
	},
);

Then(
	'at least one event card appears in the Popular Events section',
	async function (this: World): Promise<void> {
		await runStep(
			'at least one event card appears in the Popular Events section',
			async () => {
				const result = await this.getPage(
					'web',
					'home',
				).verifyAtLeastOneEventCardInSection('Popular Events');
				assertSuccess(result);
			},
		);
	},
);

Then(
	'each event card shows event name, date, venue, and price',
	async function (this: World): Promise<void> {
		await runStep(
			'each event card shows event name, date, venue, and price',
			async () => {
				const result = await this.getPage(
					'web',
					'home',
				).verifyEventCardFields();
				assertSuccess(result);
			},
		);
	},
);

Then(
	'at least one team card appears',
	async function (this: World): Promise<void> {
		await runStep('at least one team card appears', async () => {
			const result = await this.getPage(
				'web',
				'home',
			).verifyAtLeastOneTeamCard();
			assertSuccess(result);
		});
	},
);

Then(
	'each team card shows team name',
	async function (this: World): Promise<void> {
		await runStep('each team card shows team name', async () => {
			const result = await this.getPage('web', 'home').verifyTeamCardFields();
			assertSuccess(result);
		});
	},
);

Then(
	'at least one artist card appears',
	async function (this: World): Promise<void> {
		await runStep('at least one artist card appears', async () => {
			const result = await this.getPage(
				'web',
				'home',
			).verifyAtLeastOneArtistCard();
			assertSuccess(result);
		});
	},
);

Then(
	'each artist card shows artist name, next event date, venue, and event count',
	async function (this: World): Promise<void> {
		await runStep(
			'each artist card shows artist name, next event date, venue, and event count',
			async () => {
				const result = await this.getPage(
					'web',
					'home',
				).verifyArtistCardFields();
				assertSuccess(result);
			},
		);
	},
);

Then(
	'the user sees that section:',
	async function (this: World, _docString: string): Promise<void> {
		await runStep('the user sees that section', async () => {
			const result = await this.getPage(
				'web',
				'home',
			).verifyCanMissEventsSection();
			assertSuccess(result);
		});
	},
);

Then(
	'at least one featured event card appears',
	async function (this: World): Promise<void> {
		await runStep('at least one featured event card appears', async () => {
			const result = await this.getPage(
				'web',
				'home',
			).verifyAtLeastOneFeaturedEventCard();
			assertSuccess(result);
		});
	},
);

Then(
	'each featured event card shows event type, artist name, tour name, and {string} button',
	async function (this: World, _buttonLabel: string): Promise<void> {
		await runStep(
			'each featured event card shows event type, artist name, tour name, and button',
			async () => {
				const result = await this.getPage(
					'web',
					'home',
				).verifyFeaturedEventCardFields();
				assertSuccess(result);
			},
		);
	},
);

Given(
	'the user viewed at least one event',
	{ timeout: 60_000 },
	async function (this: World): Promise<void> {
		await runStep('the user viewed at least one event', async () => {
			const result = await this.getPage(
				'web',
				'home',
			).viewEventForRecentlyViewed();
			assertSuccess(result);
		});
	},
);

Then(
	'at least one event card appears',
	async function (this: World): Promise<void> {
		await runStep('at least one event card appears', async () => {
			const result = await this.getPage(
				'web',
				'home',
			).verifyAtLeastOneEventCard();
			assertSuccess(result);
		});
	},
);

Then(
	'at least one event card matches a previously viewed event',
	async function (this: World): Promise<void> {
		await runStep(
			'at least one event card matches a previously viewed event',
			async () => {
				const result = await this.getPage(
					'web',
					'home',
				).verifyEventMatchesPreviouslyViewed();
				assertSuccess(result);
			},
		);
	},
);

Then(
	/^each event card shows price less than \$50$/,
	async function (this: World): Promise<void> {
		await runStep('each event card shows price less than $50', async () => {
			const result = await this.getPage(
				'web',
				'home',
			).verifyEventCardPriceUnder50();
			assertSuccess(result);
		});
	},
);

Then(
	'at least one weekend event card appears',
	async function (this: World): Promise<void> {
		await runStep('at least one weekend event card appears', async () => {
			const result = await this.getPage(
				'web',
				'home',
			).verifyAtLeastOneWeekendEventCard();
			assertSuccess(result);
		});
	},
);

Then(
	'each event card falls within the weekend date range',
	async function (this: World): Promise<void> {
		await runStep(
			'each event card falls within the weekend date range',
			async () => {
				const result = await this.getPage(
					'web',
					'home',
				).verifyEventCardWithinWeekend();
				assertSuccess(result);
			},
		);
	},
);

Then(
	'the following category links are visible:',
	async function (this: World, dataTable: DataTable): Promise<void> {
		await runStep('the following category links are visible', async () => {
			const links = tableColumnValues(dataTable);
			const result = await this.getPage('web', 'home').verifyCategoryLinks(
				links,
			);
			assertSuccess(result);
		});
	},
);

Then(
	'the {string} feature card is visible',
	async function (this: World, name: string): Promise<void> {
		await runStep(`the "${name}" feature card is visible`, async () => {
			const result = await this.getPage('web', 'home').verifyFeatureCard(name);
			assertSuccess(result);
		});
	},
);

Then(
	'at least one testimonial card appears',
	async function (this: World): Promise<void> {
		await runStep('at least one testimonial card appears', async () => {
			const result = await this.getPage(
				'web',
				'home',
			).verifyAtLeastOneTestimonialCard();
			assertSuccess(result);
		});
	},
);

Then(
	'each testimonial shows star rating, title, and review text',
	async function (this: World): Promise<void> {
		await runStep(
			'each testimonial shows star rating, title, and review text',
			async () => {
				const result = await this.getPage(
					'web',
					'home',
				).verifyTestimonialFields();
				assertSuccess(result);
			},
		);
	},
);

Then(
	'the phone number input field is visible',
	async function (this: World): Promise<void> {
		await runStep('the phone number input field is visible', async () => {
			const result = await this.getPage(
				'web',
				'home',
			).verifyPhoneInputVisible();
			assertSuccess(result);
		});
	},
);

Then(
	'the {string} link is visible',
	async function (this: World, label: string): Promise<void> {
		await runStep(`the "${label}" link is visible`, async () => {
			const result = await this.getPage('web', 'home').verifyAppStoreLink(
				label,
			);
			assertSuccess(result);
		});
	},
);

Then(
	'the footer section is visible',
	async function (this: World): Promise<void> {
		await runStep('the footer section is visible', async () => {
			const result = await this.getPage('web', 'home').verifyFooterVisible();
			assertSuccess(result);
		});
	},
);

Then(
	'the {string} section links are visible',
	async function (this: World, sectionName: string): Promise<void> {
		await runStep(
			`the "${sectionName}" section links are visible`,
			async () => {
				const result = await this.getPage(
					'web',
					'home',
				).verifyFooterSectionLinks(sectionName);
				assertSuccess(result);
			},
		);
	},
);

Then(
	'the copyright text is visible',
	async function (this: World): Promise<void> {
		await runStep('the copyright text is visible', async () => {
			const result = await this.getPage('web', 'home').verifyCopyrightText();
			assertSuccess(result);
		});
	},
);

// ─── Carousel navigation ─────────────────────────────────────────────────────

Given(
	'the user captures the event card titles in the Popular Events section',
	async function (this: World): Promise<void> {
		await runStep(
			'the user captures the event card titles in the Popular Events section',
			async () => {
				const result = await this.getPage('web', 'home').captureEventCardTitles(
					'Popular Events',
				);
				assertSuccess(result);
			},
		);
	},
);

When(
	'the user presses the {string} button in the Popular Events section',
	async function (this: World, label: string): Promise<void> {
		await runStep(
			`the user presses the "${label}" button in the Popular Events section`,
			async () => {
				const homePage = this.getPage('web', 'home');
				const result =
					label === 'Next items'
						? await homePage.pressCarouselNext('Popular Events')
						: await homePage.pressCarouselPrev('Popular Events');
				assertSuccess(result);
			},
		);
	},
);

Then(
	'the event card titles in the Popular Events section are different from the captured titles',
	async function (this: World): Promise<void> {
		await runStep(
			'the event card titles in the Popular Events section are different from the captured titles',
			async () => {
				const result = await this.getPage(
					'web',
					'home',
				).verifyEventCardTitlesDifferent('Popular Events');
				assertSuccess(result);
			},
		);
	},
);

Then(
	'the event card titles in the Popular Events section match the captured titles',
	async function (this: World): Promise<void> {
		await runStep(
			'the event card titles in the Popular Events section match the captured titles',
			async () => {
				const result = await this.getPage(
					'web',
					'home',
				).verifyEventCardTitlesMatch('Popular Events');
				assertSuccess(result);
			},
		);
	},
);

Given(
	'the user captures the artist card names in the Top Artists section',
	async function (this: World): Promise<void> {
		await runStep(
			'the user captures the artist card names in the Top Artists section',
			async () => {
				const result = await this.getPage('web', 'home').captureArtistCardNames(
					'Top Artists',
				);
				assertSuccess(result);
			},
		);
	},
);

When(
	'the user presses the {string} button in the Top Artists section',
	async function (this: World, label: string): Promise<void> {
		await runStep(
			`the user presses the "${label}" button in the Top Artists section`,
			async () => {
				const homePage = this.getPage('web', 'home');
				const result =
					label === 'Next items'
						? await homePage.pressCarouselNext('Top Artists')
						: await homePage.pressCarouselPrev('Top Artists');
				assertSuccess(result);
			},
		);
	},
);

Then(
	'the artist card names in the Top Artists section are different from the captured names',
	async function (this: World): Promise<void> {
		await runStep(
			'the artist card names in the Top Artists section are different from the captured names',
			async () => {
				const result = await this.getPage(
					'web',
					'home',
				).verifyArtistCardNamesDifferent('Top Artists');
				assertSuccess(result);
			},
		);
	},
);

Then(
	'the artist card names in the Top Artists section match the captured names',
	async function (this: World): Promise<void> {
		await runStep(
			'the artist card names in the Top Artists section match the captured names',
			async () => {
				const result = await this.getPage(
					'web',
					'home',
				).verifyArtistCardNamesMatch('Top Artists');
				assertSuccess(result);
			},
		);
	},
);

// ─── Click-through navigation ────────────────────────────────────────────────

When(
	'the user presses the first event card in the Popular Events section',
	{ timeout: 60_000 },
	async function (this: World): Promise<void> {
		await runStep(
			'the user presses the first event card in the Popular Events section',
			async () => {
				const result = await this.getPage(
					'web',
					'home',
				).pressFirstEventCardInSection('Popular Events');
				assertSuccess(result);
			},
		);
	},
);

Then(
	'the user arrives at the event detail page',
	{ timeout: 60_000 },
	async function (this: World): Promise<void> {
		await runStep('the user arrives at the event detail page', () => {
			const result = this.getPage('web', 'home').verifyEventDetailPage();
			assertSuccess(result);
			return Promise.resolve();
		});
	},
);

When(
	'the user presses the first team card in the Teams Nearby section',
	{ timeout: 60_000 },
	async function (this: World): Promise<void> {
		await runStep(
			'the user presses the first team card in the Teams Nearby section',
			async () => {
				const result = await this.getPage('web', 'home').pressFirstTeamCard();
				assertSuccess(result);
			},
		);
	},
);

Then(
	"the user arrives at the team's performer page",
	{ timeout: 60_000 },
	async function (this: World): Promise<void> {
		await runStep("the user arrives at the team's performer page", () => {
			const result = this.getPage('web', 'home').verifyPerformerPage();
			assertSuccess(result);
			return Promise.resolve();
		});
	},
);

When(
	'the user presses the first artist card in the Top Artists section',
	{ timeout: 60_000 },
	async function (this: World): Promise<void> {
		await runStep(
			'the user presses the first artist card in the Top Artists section',
			async () => {
				const result = await this.getPage('web', 'home').pressFirstArtistCard();
				assertSuccess(result);
			},
		);
	},
);

Then(
	"the user arrives at the artist's performer page",
	{ timeout: 60_000 },
	async function (this: World): Promise<void> {
		await runStep("the user arrives at the artist's performer page", () => {
			const result = this.getPage('web', 'home').verifyPerformerPage();
			assertSuccess(result);
			return Promise.resolve();
		});
	},
);

When(
	'the user presses the {string} category link',
	{ timeout: 60_000 },
	async function (this: World, categoryName: string): Promise<void> {
		await runStep(
			`the user presses the "${categoryName}" category link`,
			async () => {
				const result = await this.getPage('web', 'home').pressCategoryLink(
					categoryName,
				);
				assertSuccess(result);
			},
		);
	},
);

Then(
	'the user arrives at the NFL Football category page',
	{ timeout: 60_000 },
	async function (this: World): Promise<void> {
		await runStep('the user arrives at the NFL Football category page', () => {
			const result = this.getPage(
				'web',
				'home',
			).verifyNFLFootballCategoryPage();
			assertSuccess(result);
			return Promise.resolve();
		});
	},
);

// ─── Metro in Popular Events ─────────────────────────────────────────────────

When(
	'the user presses the metro selector button',
	async function (this: World): Promise<void> {
		await runStep('the user presses the metro selector button', async () => {
			const result = await this.getPage(
				'web',
				'home',
			).pressMetroSelectorButton();
			assertSuccess(result);
		});
	},
);

Then(
	'the metro selector menu is visible',
	async function (this: World): Promise<void> {
		await runStep('the metro selector menu is visible', async () => {
			const result = await this.getPage(
				'web',
				'home',
			).verifyMetroSelectorMenuVisible();
			assertSuccess(result);
		});
	},
);

Then(
	'the user chooses a different metro area from the menu',
	{ timeout: 60_000 },
	async function (this: World): Promise<void> {
		await runStep(
			'the user chooses a different metro area from the menu',
			async () => {
				const result = await this.getPage(
					'web',
					'home',
				).chooseDifferentMetroFromMenu();
				assertSuccess(result);
			},
		);
	},
);

Then(
	'the Popular Events section heading includes the selected metro area name',
	async function (this: World): Promise<void> {
		await runStep(
			'the Popular Events section heading includes the selected metro area name',
			async () => {
				const result = await this.getPage(
					'web',
					'home',
				).verifyPopularEventsSectionHeadingIncludesSelectedMetro();
				assertSuccess(result);
			},
		);
	},
);

Then(
	'the event cards in the Popular Events section refresh with new content',
	async function (this: World): Promise<void> {
		await runStep(
			'the event cards in the Popular Events section refresh with new content',
			async () => {
				const result = await this.getPage(
					'web',
					'home',
				).verifyPopularEventsCardsRefreshed();
				assertSuccess(result);
			},
		);
	},
);
