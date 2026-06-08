function xpathLiteral(value: string): string {
	if (!value.includes("'")) return `'${value}'`;
	const parts = value.split("'").map((part) => `'${part}'`);
	return `concat(${parts.join(`, "'", `)})`;
}

const ASK_SCREEN_CONTAINER_TEST_ID = 'AskTabScreenContainer';
// biome-ignore lint/security/noSecrets: Native test IDs from the mobile app, not credentials.
const ASK_TAB_BUTTON_TEST_ID = 'AskTabButton';
// biome-ignore lint/security/noSecrets: Native test IDs from the mobile app, not credentials.
const BUY_TAB_BUTTON_TEST_ID = 'BuyTabButton';

export const ASK_SELECTORS_NATIVE_ANDROID = {
	screen: {
		container: `//*[@content-desc="${ASK_SCREEN_CONTAINER_TEST_ID}"]`,
	},
	tabBar: {
		activeTab(label: string) {
			const lit = xpathLiteral(tabTestId(label));
			return `//*[@content-desc=${lit} and (@selected="true" or @checked="true")]`;
		},
		tab(label: string) {
			const lit = xpathLiteral(tabTestId(label));
			return `//*[@content-desc=${lit}]`;
		},
	},
} as const;

export const ASK_SELECTORS_NATIVE_IOS = {
	screen: {
		container: `//*[@name="${ASK_SCREEN_CONTAINER_TEST_ID}" or @label="${ASK_SCREEN_CONTAINER_TEST_ID}"]`,
	},
	tabBar: {
		activeTab(label: string) {
			const lit = xpathLiteral(tabTestId(label));
			return `//*[(self::XCUIElementTypeButton or self::XCUIElementTypeOther) and (@name=${lit} or @label=${lit}) and (@selected="true" or @value="1")]`;
		},
		tab(label: string) {
			const lit = xpathLiteral(tabTestId(label));
			return `//*[(self::XCUIElementTypeButton or self::XCUIElementTypeOther) and (@name=${lit} or @label=${lit})]`;
		},
	},
} as const;

function tabTestId(label: string): string {
	return label === 'Ask' ? ASK_TAB_BUTTON_TEST_ID : BUY_TAB_BUTTON_TEST_ID;
}

export type AskSelectorsNative =
	| typeof ASK_SELECTORS_NATIVE_ANDROID
	| typeof ASK_SELECTORS_NATIVE_IOS;
