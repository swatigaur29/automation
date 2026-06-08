const UI_SELECTOR_PREFIX = 'android=new UiSelector().resourceIdMatches(".*';
const UI_SELECTOR_SUFFIX = '")';

const resourceIdSelector = (ids: readonly string[]): string =>
	`${UI_SELECTOR_PREFIX}(${ids.join('|')})${UI_SELECTOR_SUFFIX}`;

export const SETTINGS_SELECTORS_ANDROID = Object.freeze({
	// Main list container holding the top-level preferences (Android 14 vs 15)
	mainList: resourceIdSelector([
		'recycler_view',
		'main_content',
		'settings_homepage_container',
	]),
	systemUiCloseButton: resourceIdSelector(['aerr_close']),
	// System UI ANR dialog pieces that can block the screen on slow boots
	systemUiErrorTitle: resourceIdSelector(['alertTitle']),
	systemUiWaitButton: resourceIdSelector(['aerr_wait']),
	// Top app bar title showing "Settings"
	title: resourceIdSelector(['action_bar_title', 'homepage_title']),
});
