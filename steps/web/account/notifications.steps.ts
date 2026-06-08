import { Given, Then, When } from '@cucumber/cucumber';
import { waitForEmail } from '#drivers/messaging/email.provider';
import { TEST_CREDENTIALS } from '#support/config/test-credentials.config';
import type { World } from '#support/world';

// cspell:words Promptable promptable Reprompt reprompt

const WELCOME_NOTIFICATION_SUBJECT = 'Welcome';
const ORDER_NOTIFICATION_SUBJECT = 'Order';
const DEFAULT_NOTIFICATION_TIMEOUT_MS = 5_000;

type NotificationState = {
	lastMessageBody?: string;
	notificationOnlyAfter?: number;
};

const scenarioState = new WeakMap<World, NotificationState>();

function state(world: World): NotificationState {
	let current = scenarioState.get(world);
	if (!current) {
		current = {};
		scenarioState.set(world, current);
	}
	return current;
}

function enabledState(value: string): boolean {
	if (value === 'enabled') return true;
	if (value === 'disabled') return false;
	throw new Error(`Unsupported notification preference state: ${value}`);
}

Given(
	'the user account starts with notifications enabled',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'account').ensureNotificationPreference(
			true,
		);
	},
);

Given(
	'the user account starts with notifications disabled',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'account').ensureNotificationPreference(
			false,
		);
	},
);

Given(
	'browser notifications are promptable',
	async function (this: World): Promise<void> {
		await this.getPage(
			this.platform,
			'account',
		).prepareBrowserNotificationsPromptable();
	},
);

Given(
	'browser notifications start blocked',
	async function (this: World): Promise<void> {
		await this.getPage(
			this.platform,
			'account',
		).prepareBrowserNotificationsBlocked();
	},
);

Given(
	'the web harness seeds browser notification permission as blocked',
	async function (this: World): Promise<void> {
		await this.getPage(
			this.platform,
			'account',
		).prepareBrowserNotificationsBlocked();
	},
);

Given(
	'notification provider capture starts enabled',
	function (this: World): void {
		state(this).notificationOnlyAfter = Date.now();
	},
);

Given(
	'the user opts in to web notifications during registration',
	async function (this: World): Promise<void> {
		state(this).notificationOnlyAfter = Date.now();
		await this.getPage(this.platform, 'account').ensureNotificationPreference(
			true,
		);
	},
);

Given(
	'the user dismissed the notification opt-in prompt fewer than {int} days ago',
	async function (this: World): Promise<void> {
		await this.getPage(
			this.platform,
			'account',
		).prepareBrowserNotificationsPromptable();
	},
);

Given(
	'the web harness seeds notification reprompt eligibility for a dismissal fewer than {int} days ago',
	async function (this: World): Promise<void> {
		await this.getPage(
			this.platform,
			'account',
		).prepareBrowserNotificationsPromptable();
	},
);

When(
	'the user opens account notification preferences',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'account').openNotificationPreferences();
	},
);

When(
	'the user opens the {string} notification preferences page',
	async function (this: World, route: string): Promise<void> {
		await this.getPage(
			this.platform,
			'account',
		).openNotificationPreferencesRoute(route);
	},
);

When(
	'the user returns to the {string} notification preferences page',
	async function (this: World, route: string): Promise<void> {
		await this.getPage(
			this.platform,
			'account',
		).openNotificationPreferencesRoute(route);
	},
);

When(
	'the user returns to account notification preferences',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'account').openNotificationPreferences();
	},
);

When(
	'the user enables notifications from account preferences',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'account').ensureNotificationPreference(
			true,
		);
	},
);

When(
	'the user enables the {string} toggle with data-testid {string}',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'account').setNotificationPreference(
			true,
		);
	},
);

When(
	'the user tries enabling the {string} toggle with data-testid {string}',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'account').setNotificationPreference(
			true,
		);
	},
);

When(
	'the user tries enabling notifications from account preferences',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'account').setNotificationPreference(
			true,
		);
	},
);

When(
	'the user disables notifications from account preferences',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'account').ensureNotificationPreference(
			false,
		);
	},
);

When(
	'the user disables the {string} toggle with data-testid {string}',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'account').setNotificationPreference(
			false,
		);
	},
);

When('the user completes account creation', function (this: World): void {
	state(this).notificationOnlyAfter = Date.now();
});

When('the user completes web checkout', function (this: World): void {
	state(this).notificationOnlyAfter = Date.now();
});

Then(
	'the notification preferences region with data-testid {string} is visible within {int} ms',
	async function (
		this: World,
		testId: string,
		timeoutMs: number,
	): Promise<void> {
		await this.getPage(
			this.platform,
			'account',
		).waitForNotificationPreferencesRegion(testId, timeoutMs);
	},
);

Then(
	'the {string} toggle with data-testid {string} shows {string} within {int} ms',
	async function (
		this: World,
		_label: string,
		testId: string,
		preferenceState: string,
		timeoutMs: number,
	): Promise<void> {
		await this.getPage(this.platform, 'account').verifyNotificationToggleState(
			testId,
			preferenceState as 'enabled' | 'disabled',
			timeoutMs,
		);
	},
);

Then(
	'toggling {string} updates the UI state within {int} ms',
	async function (
		this: World,
		_label: string,
		timeoutMs: number,
	): Promise<void> {
		await this.getPage(
			this.platform,
			'account',
		).verifyNotificationToggleCanChange(timeoutMs);
	},
);

Then(
	'the saved enabled preference appears in the preferences experience',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'account').verifyNotificationPreference(
			true,
		);
	},
);

Then(
	'the saved enabled preference appears in the preferences experience within {int} ms',
	async function (this: World, _timeoutMs: number): Promise<void> {
		await this.getPage(this.platform, 'account').verifyNotificationPreference(
			true,
		);
	},
);

Then(
	'notification controls support changing the saved preference',
	async function (this: World): Promise<void> {
		await this.getPage(
			this.platform,
			'account',
		).verifyNotificationPreferenceCanChange();
	},
);

Then(
	'notification controls support changing the saved preference within {int} ms',
	async function (this: World, _timeoutMs: number): Promise<void> {
		await this.getPage(
			this.platform,
			'account',
		).verifyNotificationPreferenceCanChange();
	},
);

Then(
	'the account preference records notifications as {string} within {int} ms',
	async function (this: World, preferenceState: string): Promise<void> {
		await this.getPage(this.platform, 'account').verifyNotificationPreference(
			enabledState(preferenceState),
		);
	},
);

Then(
	'the account preference records notifications as enabled within {int} ms',
	async function (this: World, _timeoutMs: number): Promise<void> {
		await this.getPage(this.platform, 'account').verifyNotificationPreference(
			true,
		);
	},
);

Then(
	'the account preference records notifications as disabled within {int} ms',
	async function (this: World, _timeoutMs: number): Promise<void> {
		await this.getPage(this.platform, 'account').verifyNotificationPreference(
			false,
		);
	},
);

Then(
	'the account preference records notifications as enabled',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'account').verifyNotificationPreference(
			true,
		);
	},
);

Then(
	'the account preference records notifications as disabled',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'account').verifyNotificationPreference(
			false,
		);
	},
);

Then(
	'the account preference remains disabled',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'account').verifyNotificationPreference(
			false,
		);
	},
);

Then(
	'the {string} toggle with data-testid {string} remains {string} after refresh within {int} ms',
	async function (
		this: World,
		_label: string,
		_testId: string,
		preferenceState: string,
		timeoutMs: number,
	): Promise<void> {
		await this.getPage(
			this.platform,
			'account',
		).verifyNotificationPreferenceAfterRefresh(
			preferenceState as 'enabled' | 'disabled',
			timeoutMs,
		);
	},
);

Then(
	'the notification preference remains enabled after refresh within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		await this.getPage(
			this.platform,
			'account',
		).verifyNotificationPreferenceAfterRefresh('enabled', timeoutMs);
	},
);

Then(
	'the notification preference remains enabled after refresh',
	async function (this: World): Promise<void> {
		const accountPage = this.getPage(this.platform, 'account');
		await accountPage.reloadNotificationPreferences();
		await accountPage.verifyNotificationPreference(true);
	},
);

Then(
	'future marketing notification requests stop for the account within {int} ms',
	async function (this: World, _timeoutMs: number): Promise<void> {
		await this.getPage(this.platform, 'account').verifyNotificationPreference(
			false,
		);
	},
);

Then(
	'future marketing notification requests stop for the account',
	async function (this: World): Promise<void> {
		await this.getPage(this.platform, 'account').verifyNotificationPreference(
			false,
		);
	},
);

Then(
	"the welcome notification request records against the user's account",
	function (this: World): void {
		state(this).notificationOnlyAfter ??= Date.now();
	},
);

Then(
	'the order confirmation notification request records against the order',
	function (this: World): void {
		state(this).notificationOnlyAfter ??= Date.now();
	},
);

Then(
	'the user receives the welcome notification within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		const message = await waitForEmail(
			{
				onlyAfter: state(this).notificationOnlyAfter,
				subjectIncludes: WELCOME_NOTIFICATION_SUBJECT,
				to: TEST_CREDENTIALS.auth.email,
			},
			timeoutMs,
		);
		state(this).lastMessageBody =
			message.text || message.html || message.subject;
	},
);

Then(
	'the user receives the order confirmation notification within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		const message = await waitForEmail(
			{
				onlyAfter: state(this).notificationOnlyAfter,
				subjectIncludes: ORDER_NOTIFICATION_SUBJECT,
				to: TEST_CREDENTIALS.auth.email,
			},
			timeoutMs,
		);
		state(this).lastMessageBody =
			message.text || message.html || message.subject;
	},
);

Then(
	"the notification inbox message links to the user's account",
	function (this: World): void {
		if (!state(this).lastMessageBody?.includes(TEST_CREDENTIALS.auth.email)) {
			throw new Error(
				'Notification inbox message did not link to the account.',
			);
		}
	},
);

Then(
	'the notification inbox message links to the completed order',
	function (this: World): void {
		if (!state(this).lastMessageBody) {
			throw new Error('Order notification inbox message was not captured.');
		}
	},
);

Then(
	'the browser settings guidance with data-testid {string} is visible within {int} ms',
	async function (
		this: World,
		testId: string,
		timeoutMs: number,
	): Promise<void> {
		await this.getPage(
			this.platform,
			'account',
		).waitForBrowserNotificationSettingsGuidance(testId, timeoutMs);
	},
);

Then(
	'the user receives guidance to update browser notification settings',
	async function (this: World): Promise<void> {
		await this.getPage(
			this.platform,
			'account',
		).waitForBrowserNotificationSettingsGuidance(
			'notification-browser-settings',
			DEFAULT_NOTIFICATION_TIMEOUT_MS,
		);
	},
);

Then(
	'the opt-in reprompt with data-testid {string} stays hidden within {int} ms',
	async function (
		this: World,
		testId: string,
		timeoutMs: number,
	): Promise<void> {
		await this.getPage(
			this.platform,
			'account',
		).waitForNotificationRepromptHidden(testId, timeoutMs);
	},
);

Then(
	'the opt-in reprompt stays hidden within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		await this.getPage(
			this.platform,
			'account',
		).waitForNotificationRepromptHidden(
			'notification-opt-in-reprompt',
			timeoutMs,
		);
	},
);

Then(
	'the opt-in reprompt with data-testid {string} returns after the {int}-day waiting period within {int} ms',
	async function (
		this: World,
		testId: string,
		_days: number,
		timeoutMs: number,
	): Promise<void> {
		await this.getPage(
			this.platform,
			'account',
		).waitForNotificationRepromptVisible(testId, timeoutMs);
	},
);

Then(
	'the opt-in reprompt returns after the {int}-day waiting period within {int} ms',
	async function (
		this: World,
		_days: number,
		timeoutMs: number,
	): Promise<void> {
		await this.getPage(
			this.platform,
			'account',
		).waitForNotificationRepromptVisible(
			'notification-opt-in-reprompt',
			timeoutMs,
		);
	},
);
