// cspell:disable
import { xpathLiteral } from '#selectors/home.selectors';

const SITEMAP_ROOT = `(//main | //*[@role='main'])[1]`;
const URL_NAVIGATION_ROOT =
	`(${SITEMAP_ROOT}//nav[.//a[@href]]` +
	` | ${SITEMAP_ROOT}//section[.//a[@href]]` +
	` | ${SITEMAP_ROOT}//*[self::ul or self::ol][.//a[@href]])[1]`;
const DISCOVERY_LINK =
	`//header//a[@href='/' or contains(@href,'/discover')]` +
	` | //footer//a[@href='/' or contains(@href,'/discover')]` +
	` | //a[normalize-space()='the app' and (@href='/' or contains(@href,'/discover'))]`;

export const SITEMAP_SELECTORS_WEB = {
	discoveryLink: DISCOVERY_LINK,
	globalFooter: `//footer | //*[@role='contentinfo']`,
	globalHeader: `//header | //*[@role='banner']`,
	index: {
		cityLinks: `${SITEMAP_ROOT}//section[.//*[self::h2 or self::h3][contains(normalize-space(),'Major Cities') or contains(normalize-space(),'Metropolitan Areas')]]//a[@href]`,
		emptyLists: `${SITEMAP_ROOT}//ul[not(.//li)] | ${SITEMAP_ROOT}//ol[not(.//li)]`,
		moreCitiesLink: `${SITEMAP_ROOT}//a[contains(normalize-space(),'More Cities')]`,
		moreTicketsLinkForPerformerCategory: `${SITEMAP_ROOT}//section[.//a[contains(@href,'/html-sitemap/performers/')]][.//a[contains(normalize-space(),'More')]]//a[contains(normalize-space(),'More')][1]`,
		moreVenuesLink: `${SITEMAP_ROOT}//a[contains(normalize-space(),'More Venues')]`,
		performerCategorySections: `${SITEMAP_ROOT}//section[.//a[contains(@href,'/html-sitemap/performers/')]][.//h2 or .//h3]`,
		sitemapLinks: `${SITEMAP_ROOT}//a[@href='/html-sitemap/performers' or @href='/html-sitemap/venues' or @href='/html-sitemap/metros' or @href='/html-sitemap/matchups']`,
		unavailableSections: `${SITEMAP_ROOT}//section[not(.//a[@href])]`,
		venueLinks: `${SITEMAP_ROOT}//section[.//*[self::h2 or self::h3][normalize-space()='Venues']]//a[@href]`,
	},
	notFound: {
		heading(text: string) {
			const lit = xpathLiteral(text);
			return `${SITEMAP_ROOT}//h1[normalize-space()=${lit}] | ${SITEMAP_ROOT}//h2[normalize-space()=${lit}]`;
		},
		recoveryCta(text: string) {
			const lit = xpathLiteral(text);
			return `${SITEMAP_ROOT}//a[normalize-space()=${lit}] | ${SITEMAP_ROOT}//button[normalize-space()=${lit}]`;
		},
	},
	page: {
		heading(text: string) {
			const lit = xpathLiteral(text);
			return `${SITEMAP_ROOT}//h1[normalize-space()=${lit}]`;
		},
		mainHeading: `${SITEMAP_ROOT}//h1`,
		section(heading: string) {
			const lit = xpathLiteral(heading);
			return `${SITEMAP_ROOT}//*[self::h2 or self::h3][normalize-space()=${lit}]`;
		},
	},
	urlNavigation: {
		container: URL_NAVIGATION_ROOT,
		linkAt(index: number) {
			return `(${URL_NAVIGATION_ROOT}//a[@href])[${index}]`;
		},
		linkByText(text: string) {
			const lit = xpathLiteral(text);
			return `${URL_NAVIGATION_ROOT}//a[normalize-space()=${lit}]`;
		},
		links: `${URL_NAVIGATION_ROOT}//a[@href]`,
	},
} as const;
// cspell:enable
