// cspell:words mkto GETADMO getademo SEMORURC semorurc
function xpathLiteral(value: string): string {
	if (!value.includes("'")) return `'${value}'`;
	if (!value.includes('"')) return `"${value}"`;

	return `concat(${value
		.split("'")
		.map((part) => `'${part}'`)
		.join(', "\'", ')})`;
}

const DEMO_FORM_ID = 'mktoForm_1683';

export const JUNIPER_SQUARE_SELECTORS_WEB = {
	allVisibleInlineErrors: `#${DEMO_FORM_ID} .mktoError`,
	consentCheckbox: `#${DEMO_FORM_ID} input[name="explicitOptIn"]`,
	consentLabel: (text: string) =>
		`//label[contains(normalize-space(), ${xpathLiteral(text)})]`,
	demoForm: `#${DEMO_FORM_ID}`,
	fieldErrorByLabel: (label: string) =>
		`//form[@id='${DEMO_FORM_ID}']//label[contains(normalize-space(), ${xpathLiteral(label)})]/ancestor::*[contains(@class,'mktoFormRow')][1]//*[contains(@class,'mktoError')]`,
	fieldInputByLabel: (label: string) =>
		`(//form[@id='${DEMO_FORM_ID}']//label[contains(normalize-space(), ${xpathLiteral(label)})]/following::*[self::input or self::select])[1]`,
	fieldSelectByLabel: (label: string) =>
		`(//form[@id='${DEMO_FORM_ID}']//label[contains(normalize-space(), ${xpathLiteral(label)})]/following::select)[1]`,
	formRowNth: (n: number) =>
		`xpath=(//form[@id='${DEMO_FORM_ID}']//*[contains(@class,'mktoFormRow')])[${n}]`,
	formRows: `#${DEMO_FORM_ID} .mktoFormRow`,
	headerGetDemoLink: `//header//a[contains(translate(normalize-space(.), 'GETADMO', 'getademo'), 'get a demo')] | //nav//a[contains(translate(normalize-space(.), 'GETADMO', 'getademo'), 'get a demo')]`,
	pageHeading: (text: string) =>
		`//h1[contains(normalize-space(), ${xpathLiteral(text)})] | //h2[contains(normalize-space(), ${xpathLiteral(text)})]`,
	privacyNoticeLink: `#${DEMO_FORM_ID} a[href*="privacy"]`,
	seeMoreResourcesLink: `//a[contains(translate(normalize-space(.), 'SEMORURC', 'semorurc'), 'see more resources') or contains(@href,'/resources')]`,
	submitButton: `#${DEMO_FORM_ID} button.mktoButton`,
	successFeedback: '[x-ref="feedback"]',
	successMessageText: '[x-ref="feedback"] p',
	urls: {
		home: 'https://www.junipersquare.com',
		learnMore: 'https://www.junipersquare.com/learn-more',
		resources: 'https://www.junipersquare.com/resources',
	},
} as const;

export type JuniperSquareSelectorsWeb = typeof JUNIPER_SQUARE_SELECTORS_WEB;

export { xpathLiteral };
