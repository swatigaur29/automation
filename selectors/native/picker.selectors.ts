/**
 * XPath for native picker / dropdown rows by visible option text (Appium).
 * Other `selectors/native/*` modules are screen-specific (settings, crash dialog); this is shared driver UI.
 */

const IOS_OPTION_ATTRS = ['label', 'name', 'value'] as const;
const ANDROID_OPTION_ATTRS = ['text', 'content-desc', 'resource-id'] as const;

function toXPathLiteral(value: string): string {
	if (!value.includes('"')) return `"${value}"`;
	if (!value.includes("'")) return `'${value}'`;

	return `concat("${value.replace(/"/g, '", \'"\', "')}")`;
}

/** XPath to a node whose label/text (per platform) equals `option`. */
export function nativePickerOptionXPath(
	isIos: boolean,
	option: string,
): string {
	const lit = toXPathLiteral(option);
	const attrs = isIos ? IOS_OPTION_ATTRS : ANDROID_OPTION_ATTRS;
	const predicates = attrs.map((a) => `@${a}=${lit}`).join(' or ');

	return `//*[${predicates}]`;
}
