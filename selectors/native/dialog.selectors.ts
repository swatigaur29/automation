export const DIALOG_SELECTORS_ANDROID = Object.freeze({
	closeAppButton: [
		'//*[@text="Close app"]',
		'//*[@content-desc="Close app"]',
		'//android.widget.Button[@text="Close app"]',
	] as readonly string[],
});
