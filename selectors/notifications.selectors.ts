function xpathLiteral(value: string): string {
	if (!value.includes("'")) return `'${value}'`;
	if (!value.includes('"')) return `"${value}"`;

	return `concat(${value
		.split("'")
		.map((part) => `'${part}'`)
		.join(', "\'", ')})`;
}

function lowerTextContains(value: string): string {
	return `contains(translate(normalize-space(.),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),${xpathLiteral(
		value.toLowerCase(),
	)})`;
}

function inputTypeSelector(label: string): string {
	const lower = label.toLowerCase();
	if (lower.includes('email')) return ` | //main//input[@type='email']`;
	if (lower.includes('phone')) return ` | //main//input[@type='tel']`;
	return '';
}

export const NOTIFICATIONS_SELECTORS_WEB = {
	errorMessage(text?: string): string {
		const base = `//*[@role='alert' or @aria-live or contains(@class,'error') or contains(@class,'Error') or contains(@data-testid,'error')]`;
		if (!text) return `(${base})[1]`;
		return `(${base}[contains(normalize-space(.), ${xpathLiteral(text)})] | //*[contains(normalize-space(.), ${xpathLiteral(text)})])[1]`;
	},
	field(label: string): string {
		const lit = xpathLiteral(label);
		const lower = label.toLowerCase();
		return `(//main//label[contains(normalize-space(.), ${lit})]//input | //main//label[contains(normalize-space(.), ${lit})]/following::input[1] | //main//input[@aria-label=${lit} or @placeholder=${lit} or @name=${xpathLiteral(lower.replaceAll(' ', '_'))} or @name=${xpathLiteral(lower.replaceAll(' ', ''))}]${inputTypeSelector(label)})[1]`;
	},
	heading: `(
		//main//h1[${lowerTextContains('sms alerts')} or ${lowerTextContains('text alerts')} or ${lowerTextContains('sms')}]
		| //h1[${lowerTextContains('sms alerts')} or ${lowerTextContains('text alerts')} or ${lowerTextContains('sms')}]
	)[1]`,
	pageReady: `(//main | //*[@role='main'])[1]`,
	submitButton(label = 'Sign Up'): string {
		const lit = xpathLiteral(label);
		return `(//main//button[normalize-space()=${lit} or contains(normalize-space(.), ${lit})] | //main//input[@type='submit' and (@value=${lit} or contains(@value, ${lit}))])[1]`;
	},
	successMessage: `(
		//*[@role='status' or @aria-live or contains(@class,'success') or contains(@class,'Success') or contains(@data-testid,'success')]
		| //main//*[${lowerTextContains('success')} or ${lowerTextContains('signed up')} or ${lowerTextContains('subscribed')} or ${lowerTextContains('opted in')} or ${lowerTextContains('thank you')}]
	)[1]`,
	urlPattern: /\/notifications\/sms-alerts(?:[/?#]|$)/,
} as const;

export type NotificationsSelectorsWeb = typeof NOTIFICATIONS_SELECTORS_WEB;
