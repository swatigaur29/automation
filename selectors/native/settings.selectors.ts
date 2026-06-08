// cspell:ignoreWords XCUI

export const SETTINGS_SELECTORS_IOS = Object.freeze({
	rootTable: '-ios class chain:**/XCUIElementTypeTable',
	searchField:
		// biome-ignore lint/security/noSecrets: Selector, not a secret
		'-ios predicate string:type == "XCUIElementTypeSearchField" AND name == "Search"',
});
