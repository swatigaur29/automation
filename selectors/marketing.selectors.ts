function xpathLiteral(value: string): string {
	if (!value.includes("'")) return `'${value}'`;
	if (!value.includes('"')) return `"${value}"`;

	return `concat(${value
		.split("'")
		.map((part) => `'${part}'`)
		.join(', "\'", ')})`;
}

function lowerTextContains(value: string): string {
	return `contains(translate(normalize-space(),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),${xpathLiteral(
		value.toLowerCase(),
	)})`;
}

const PICKS_HEADING_TEXTS = [
	'Picks',
	'Recommended Picks',
	'Recommended for You',
];
const PICKS_REVIEWS_TEXTS = [
	'Reviews',
	'What fans are saying',
	'What fans say',
	'Loved by fans',
];
const PICKS_FAQ_TEXTS = ['FAQ', 'FAQs', 'Frequently Asked Questions'];
const PICKS_UNAVAILABLE_TEXTS = [
	'No picks available',
	'Picks are unavailable',
	'No recommendations available',
	'Recommendations are unavailable',
	'Check back later',
];

function containsNormalizedText(text: string): string {
	return `contains(normalize-space(.), ${xpathLiteral(text)})`;
}

function anyHeading(texts: readonly string[]): string {
	return texts
		.map(
			(text) =>
				`//main//*[self::h1 or self::h2 or self::h3][${containsNormalizedText(text)}]`,
		)
		.join(' | ');
}

function anySection(texts: readonly string[]): string {
	return texts
		.map(
			(text) =>
				`//main//*[self::section or self::div][.//*[self::h1 or self::h2 or self::h3][${containsNormalizedText(text)}]]`,
		)
		.join(' | ');
}

const PICK_CARD_LINK_SELECTOR =
	"//main//a[(contains(@href,'/events/') or contains(@href,'/performers/') or contains(@href,'/teams/') or contains(@href,'/mlb/') or contains(@href,'/nba/') or contains(@href,'/nfl/') or contains(@href,'/nhl/') or contains(@href,'/mls/')) and (.//img or .//picture or .//*[self::h2 or self::h3 or self::h4 or self::span][normalize-space()])]";

const PICK_CARD_SELECTOR = `${PICK_CARD_LINK_SELECTOR}/ancestor::*[self::article or self::li or self::div][1]`;
const BLOG_CARD_LINK_SELECTOR =
	"//main//a[contains(@href,'/blog/')][.//*[self::h2 or self::h3 or self::span][normalize-space()] or normalize-space()]";

const BLOG_CARD_SELECTOR = `${BLOG_CARD_LINK_SELECTOR}/ancestor::*[self::article or self::li or self::div][1]`;

function faqSectionContentSelector(): string {
	const faqHeadingMatch = PICKS_FAQ_TEXTS.map((text) =>
		containsNormalizedText(text),
	).join(' or ');

	return `//main//*[self::section or self::div][.//*[self::h2 or self::h3][${faqHeadingMatch}]]`;
}

function heroSelector(): string {
	const ctaTexts = ['Sign up', 'Get started', 'Create account', 'Join now'];
	const ctaMatch = ctaTexts
		.map((text) => `contains(normalize-space(.), ${xpathLiteral(text)})`)
		.join(' or ');

	return `//main//*[self::section or self::div][.//*[self::h1 or self::h2][contains(normalize-space(.), ${xpathLiteral('Picks')})] and (.//a[${ctaMatch}] or .//button[${ctaMatch}])]`;
}

export const MARKETING_SELECTORS_WEB = {
	appDownloadCta: `(
		//main//a[contains(@href,'apps.apple.com') or contains(@href,'play.google.com')]
		| //main//a[${lowerTextContains('get the app')} or ${lowerTextContains('download app')} or ${lowerTextContains('download the app')}]
		| //main//button[${lowerTextContains('get the app')} or ${lowerTextContains('download app')} or ${lowerTextContains('download the app')}]
	)[1]`,
	couponCard(index?: number): string {
		const selector = `(
			//main//*[self::article or self::section or self::li or self::div][
				.//button[${lowerTextContains('details')} or ${lowerTextContains('terms')} or ${lowerTextContains('redeem')} or ${lowerTextContains('claim')} or ${lowerTextContains('copy code')} or ${lowerTextContains('show code')} or ${lowerTextContains('view code')} or ${lowerTextContains('see code')} or ${lowerTextContains('shop now')} or ${lowerTextContains('get offer')}]
				or .//a[${lowerTextContains('details')} or ${lowerTextContains('terms')} or ${lowerTextContains('redeem')} or ${lowerTextContains('claim')} or ${lowerTextContains('copy code')} or ${lowerTextContains('show code')} or ${lowerTextContains('view code')} or ${lowerTextContains('see code')} or ${lowerTextContains('shop now')} or ${lowerTextContains('get offer')}]
				or .//*[${lowerTextContains('promo code')} or ${lowerTextContains('coupon code')} or ${lowerTextContains('use code')} or ${lowerTextContains('off')} or ${lowerTextContains('%')} or ${lowerTextContains('$')}]
			]
		)`;
		return index ? `${selector}[${index}]` : selector;
	},
	couponContent: `(
		//main//*[self::article or self::section or self::li or self::div][
			.//*[${lowerTextContains('promo code')} or ${lowerTextContains('coupon code')} or ${lowerTextContains('use code')} or ${lowerTextContains('off')}]
		]
	)[1]`,
	couponDetailContent: `(
		//*[@role='dialog'][.//*[${lowerTextContains('promo')} or ${lowerTextContains('coupon')} or ${lowerTextContains('redeem')} or ${lowerTextContains('terms')}]]
		| //main//*[self::article or self::section or self::div][.//*[${lowerTextContains('redeem')} or ${lowerTextContains('redemption')} or ${lowerTextContains('terms')} or ${lowerTextContains('fine print')} or ${lowerTextContains('offer valid')} or ${lowerTextContains('how to use')}]]
	)[1]`,
	couponDetailTrigger: `(
		//main//button[${lowerTextContains('details')} or ${lowerTextContains('terms')} or ${lowerTextContains('redeem')} or ${lowerTextContains('claim')} or ${lowerTextContains('copy code')} or ${lowerTextContains('show code')} or ${lowerTextContains('view code')} or ${lowerTextContains('see code')}]
		| //main//a[${lowerTextContains('details')} or ${lowerTextContains('terms')} or ${lowerTextContains('redeem')} or ${lowerTextContains('claim')} or ${lowerTextContains('copy code')} or ${lowerTextContains('show code')} or ${lowerTextContains('view code')} or ${lowerTextContains('see code')}]
	)[1]`,
	discoveryPathCta: `(
		//main//a[${lowerTextContains('discover events')} or ${lowerTextContains('browse events')} or ${lowerTextContains('find events')} or ${lowerTextContains('back to events')}]
		| //main//button[${lowerTextContains('discover events')} or ${lowerTextContains('browse events')} or ${lowerTextContains('find events')} or ${lowerTextContains('back to events')}]
	)[1]`,
	emptyStateGuidance: `(
		//main//*[${lowerTextContains('no promo code offers')} or ${lowerTextContains('no promo codes')} or ${lowerTextContains('no available promo codes')} or ${lowerTextContains('check back soon')}]
	)[1]`,
	heading: `(
		//main//h1[${lowerTextContains('promo code')} or ${lowerTextContains('promo codes')} or ${lowerTextContains('coupon code')}]
		| //h1[${lowerTextContains('promo code')} or ${lowerTextContains('promo codes')} or ${lowerTextContains('coupon code')}]
	)[1]`,
	pageReady: `(
		//main
		| //*[@role='main']
	)[1]`,
	picks: {
		discoveryCta:
			"//main//a[(contains(@href,'/search') or contains(@href,'/discover') or contains(@href,'/performers/') or contains(@href,'/events/') or @href='/') and (contains(normalize-space(.),'Discover') or contains(normalize-space(.),'Browse') or contains(normalize-space(.),'Explore') or contains(normalize-space(.),'Find events') or contains(normalize-space(.),'See events'))]",
		faqAnswer: `${faqSectionContentSelector()}//*[self::div or self::p][normalize-space() and not(self::button) and not(ancestor::button)]`,
		faqItem: `${faqSectionContentSelector()}//*[self::button or self::summary][normalize-space()]`,
		faqItems: `${faqSectionContentSelector()}//*[self::button or self::summary][normalize-space()]`,
		faqSection: anySection(PICKS_FAQ_TEXTS),
		heading: anyHeading(PICKS_HEADING_TEXTS),
		hero: heroSelector(),
		pickCardCard(index: number) {
			return `(${PICK_CARD_SELECTOR})[${index}]`;
		},
		pickCardCards: PICK_CARD_SELECTOR,
		pickCardLink(index: number) {
			return `(${PICK_CARD_LINK_SELECTOR})[${index}]`;
		},
		pickCardLinks: PICK_CARD_LINK_SELECTOR,
		reviewsSection: anySection(PICKS_REVIEWS_TEXTS),
		route: '/picks',
		signUpCta:
			"//main//*[self::a or self::button][contains(normalize-space(.),'Sign up') or contains(normalize-space(.),'Get started') or contains(normalize-space(.),'Create account') or contains(normalize-space(.),'Join now')]",
		unavailableGuidance: PICKS_UNAVAILABLE_TEXTS.map(
			(text) => `//main//*[${containsNormalizedText(text)}]`,
		).join(' | '),
		urlPattern: /\/picks(?:[/?#]|$)/,
	},
	promoCodeRoute: '/promo-codes',
	redemptionGuidance: `(
		//*[@role='dialog']//*[${lowerTextContains('redeem')} or ${lowerTextContains('redemption')} or ${lowerTextContains('use code')} or ${lowerTextContains('apply at checkout')} or ${lowerTextContains('copy and paste')}]
		| //main//*[${lowerTextContains('redeem')} or ${lowerTextContains('redemption')} or ${lowerTextContains('use code')} or ${lowerTextContains('apply at checkout')} or ${lowerTextContains('copy and paste')}]
	)[1]`,
	staticMarketing: {
		articleBody: `(
			//main//article//*[self::p or self::li][normalize-space()]
			| //main//*[self::section or self::div]//p[normalize-space()]
		)[1]`,
		blogCard(index?: number): string {
			return index ? `(${BLOG_CARD_SELECTOR})[${index}]` : BLOG_CARD_SELECTOR;
		},
		blogCardLink(index?: number): string {
			return index
				? `(${BLOG_CARD_LINK_SELECTOR})[${index}]`
				: BLOG_CARD_LINK_SELECTOR;
		},
		callToAction: `(
			//main//*[self::a or self::button][${lowerTextContains('get the app')} or ${lowerTextContains('download the app')} or ${lowerTextContains('download app')} or ${lowerTextContains('view open roles')} or ${lowerTextContains('open roles')} or ${lowerTextContains('explore events')}]
		)[1]`,
		contentBlock(text: string): string {
			const lit = xpathLiteral(text);
			return `(//main//*[contains(normalize-space(.), ${lit})])[1]`;
		},
		heading(text?: string): string {
			if (!text)
				return `(//main//*[self::h1 or self::h2][normalize-space()])[1]`;
			const lit = xpathLiteral(text);
			return `(//main//*[self::h1 or self::h2][contains(normalize-space(.), ${lit})] | //h1[contains(normalize-space(.), ${lit})])[1]`;
		},
		link(label: string): string {
			const lit = xpathLiteral(label);
			return `(//main//a[normalize-space()=${lit} or contains(normalize-space(.), ${lit})])[1]`;
		},
		pageRoot: `(//main | //*[@role='main'])[1]`,
	},
	terms: `(
		//*[@role='dialog']//*[${lowerTextContains('terms')} or ${lowerTextContains('fine print')} or ${lowerTextContains('restrictions')} or ${lowerTextContains('offer valid')}]
		| //main//*[${lowerTextContains('terms')} or ${lowerTextContains('fine print')} or ${lowerTextContains('restrictions')} or ${lowerTextContains('offer valid')}]
	)[1]`,
	termsSummary: `(
		//main//*[${lowerTextContains('terms apply')} or ${lowerTextContains('restrictions apply')} or ${lowerTextContains('see terms')} or ${lowerTextContains('offer valid')}]
	)[1]`,
	urlPattern: /\/promo-codes(?:[/?#]|$)/,
} as const;

export type MarketingSelectorsWeb = typeof MARKETING_SELECTORS_WEB;
export { xpathLiteral };
