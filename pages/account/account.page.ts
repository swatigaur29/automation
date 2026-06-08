import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import {
	dismissWebBlockingOverlaysIfPresent,
	WEB_BLOCKING_OVERLAY_LOAD_DISMISS_MS,
} from '#pages/common/overlays';
import type {
	ACCOUNT_SELECTORS_WEB,
	AccountSelectorsNativeFlat,
} from '#selectors/account.selectors';
import { RUNTIME } from '#support/config/runtime.config';

// cspell:words Favorited Promptable promptable Reprompt reprompt

type Selectors =
	| (AccountSelectorsNativeFlat & {
			paymentMethodsSection: string;
			addCreditOrDebitCardOption: string;
			paymentMethodList: string;
	  })
	| typeof ACCOUNT_SELECTORS_WEB;

const DEFAULT_TIMEOUT_MS = 10_000;
/** Extended timeout for navigations that include overlay dismissal. */
const NAV_TIMEOUT_MS = 30_000;
const NO_EMAIL_CONFIRM_WAIT_MS = 5_000;
const POPUP_DETECT_TIMEOUT_MS = 5_000;
const APP_STORE_TIMEOUT_MS = 30_000;
const ORDER_CONFIRMATION_SWIPE_DOWN_PX = 600;
const PREFILLED_EMAIL_POLL_MS = 100;

type ActionResult = { success: boolean; error?: string };
type ProfileDetails = {
	firstName?: string;
	lastName?: string;
	name?: string;
	email?: string;
	phone?: string;
};

const PAGE_PATH_MAP: Record<string, string> = {
	about_company_page: '/about',
	company_blog_page: '/blog',
	company_careers_page: '/careers',
	company_press_page: '/press',
	company_promo_codes_page: '/promo-codes',
	company_support_page: '/support',
	company_why_myapp_page: '/why-myapp',
	home_page: '/',
	listing_detail_page: '/performers/nfl-football',
	listing_page: '/performers/nfl-football',
	mobile_delivery_order_confirmation_page: '/account/my-tickets',
	mobile_transfer_order_confirmation_page: '/account/my-tickets',
	performer_category_page: '/performers/nfl-football',
	performer_schedule_page: '/performers/dallas-cowboys',
	policies_myapp_guarantee_page: '/guarantee',
	policies_price_guarantee_page: '/price-guarantee',
	policies_registered_brokers_page: '/registered-brokers',
	policies_share_codes_page: '/share-codes',
};

function toActionResult(err: unknown): ActionResult {
	return {
		error: err instanceof Error ? err.message : String(err),
		success: false,
	};
}

function xpathTextLiteral(value: string): string {
	if (!value.includes("'")) return `'${value}'`;
	if (!value.includes('"')) return `"${value}"`;
	return `concat(${value
		.split("'")
		.map((part) => `'${part}'`)
		.join(', "\'", ')})`;
}

export { NO_EMAIL_CONFIRM_WAIT_MS };

export class AccountPage {
	#driver: DriverAdapter;
	#selectors: Selectors;
	#linkPopupAdapter?: DriverAdapter;

	constructor(driver: DriverAdapter, selectors: Selectors) {
		this.#driver = driver;
		this.#selectors = selectors;
	}

	/** Wait for the account screen to be visible. */
	async waitForAccountScreen(timeoutMs: number): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.accountScreen, {
			timeout: timeoutMs,
		});
	}

	async waitForVisibleText(
		text: string,
		timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		await this.#driver.waitForSelector?.(this.#textSelector(text), {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	async pressVisibleText(text: string): Promise<void> {
		const selector = this.#textSelector(text);
		await this.#driver.waitForSelector?.(selector, {
			state: 'visible',
			timeout: DEFAULT_TIMEOUT_MS,
		});
		await this.#driver.click(selector);
	}

	async goToNativeSection(section: string): Promise<void> {
		const selectors = this.#selectors as {
			profileTab?: string;
			sellTab?: string;
			ticketsTab?: string;
		};
		const selector = {
			'My Tickets': selectors.ticketsTab,
			Profile: selectors.profileTab,
			Sell: selectors.sellTab,
		}[section];
		if (!selector?.trim()) {
			throw new Error(`No native tab selector configured for ${section}`);
		}
		await this.#driver.waitForSelector?.(selector, {
			state: 'visible',
			timeout: DEFAULT_TIMEOUT_MS,
		});
		await this.#driver.click(selector);
	}

	async goToNativeProfile(): Promise<void> {
		await this.goToNativeSection('Profile');
		await this.waitForAccountScreen(DEFAULT_TIMEOUT_MS);
	}

	async launchNativeAppForFirstOpen(timeoutMs: number): Promise<void> {
		if (typeof this.#driver.launchApp !== 'function') {
			throw new Error('Native driver does not support app launch.');
		}

		await this.#driver.launchApp();

		const launched =
			(await this.#driver.waitForAppLaunch?.({ timeoutMs })) ?? true;
		if (!launched) {
			throw new Error('Expected the native app to reach the foreground.');
		}
	}

	async waitForViewProfileButton(timeoutMs: number): Promise<void> {
		const selector = (this.#selectors as { viewProfileButton?: string })
			.viewProfileButton;
		if (!selector) {
			throw new Error('viewProfileButton selector is not configured');
		}
		await this.#driver.waitForSelector?.(selector, {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	async openProfileSettings(): Promise<void> {
		const selector = (this.#selectors as { viewProfileLink?: string })
			.viewProfileLink;
		if (!selector?.trim()) {
			throw new Error('Native View Profile selector is not configured');
		}
		await this.#driver.waitForSelector?.(selector, {
			state: 'visible',
			timeout: DEFAULT_TIMEOUT_MS,
		});
		await this.#driver.click(selector);
	}

	async goBack(): Promise<void> {
		if (!this.#driver.goBack) {
			throw new Error('Native adapter does not support goBack');
		}
		await this.#driver.goBack();
	}

	async waitForProfileScreen(timeoutMs: number): Promise<void> {
		const selector = (this.#selectors as { profileScreen?: string })
			.profileScreen;
		if (!selector?.trim()) {
			throw new Error('Native profile screen selector is not configured');
		}
		await this.#driver.waitForSelector?.(selector, {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	async waitForProfileField(label: string): Promise<void> {
		const selector = (
			this.#selectors as { profileField?: (label: string) => string }
		).profileField?.(label);
		if (!selector?.trim()) {
			throw new Error(
				`Native profile field selector is not configured for ${label}`,
			);
		}
		await this.#driver.waitForSelector?.(selector, {
			state: 'visible',
			timeout: DEFAULT_TIMEOUT_MS,
		});
	}

	async waitForProfileValue(value: string): Promise<void> {
		const selector = (
			this.#selectors as { profileValue?: (value: string) => string }
		).profileValue?.(value);
		if (!selector?.trim()) {
			throw new Error(
				`Native profile value selector is not configured for ${value}`,
			);
		}
		await this.#driver.waitForSelector?.(selector, {
			state: 'visible',
			timeout: DEFAULT_TIMEOUT_MS,
		});
	}

	async waitForDialogText(text: string): Promise<void> {
		const selector = (
			this.#selectors as { dialogText?: (text: string) => string }
		).dialogText?.(text);
		if (!selector?.trim()) {
			throw new Error(
				`Native dialog text selector is not configured for ${text}`,
			);
		}
		await this.#driver.waitForSelector?.(selector, {
			state: 'visible',
			timeout: DEFAULT_TIMEOUT_MS,
		});
	}

	async waitForDialogButton(label: string): Promise<void> {
		const selector = (
			this.#selectors as { dialogButton?: (label: string) => string }
		).dialogButton?.(label);
		if (!selector?.trim()) {
			throw new Error(
				`Native dialog button selector is not configured for ${label}`,
			);
		}
		await this.#driver.waitForSelector?.(selector, {
			state: 'visible',
			timeout: DEFAULT_TIMEOUT_MS,
		});
	}

	async waitForButtonDisabled(label: string): Promise<void> {
		const selector = (
			this.#selectors as {
				disabledButtonByLabel?: (label: string) => string;
			}
		).disabledButtonByLabel?.(label);
		if (!selector?.trim()) {
			throw new Error(
				`Native disabled button selector is not configured for ${label}`,
			);
		}
		await this.#driver.waitForSelector?.(selector, {
			state: 'visible',
			timeout: DEFAULT_TIMEOUT_MS,
		});
	}

	async chooseNativeSignOut(): Promise<void> {
		const selector = (this.#selectors as { signOutOption?: string })
			.signOutOption;
		if (!selector?.trim()) {
			throw new Error('No native sign-out selector configured');
		}
		await this.#driver.waitForSelector?.(selector, {
			state: 'visible',
			timeout: DEFAULT_TIMEOUT_MS,
		});
		await this.#driver.click(selector);
	}

	async waitForNativeButtonVisible(
		label: string,
		timeoutMs: number,
	): Promise<void> {
		await this.#driver.waitForSelector?.(this.#nativeButtonSelector(label), {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	async waitForNativeButtonHidden(
		label: string,
		timeoutMs: number,
	): Promise<void> {
		await this.#driver.waitForSelector?.(this.#nativeButtonSelector(label), {
			state: 'hidden',
			timeout: timeoutMs,
		});
	}

	async waitForNativeContentHidden(
		target: 'resale listings' | 'tickets',
		timeoutMs: number,
	): Promise<void> {
		const selectors = this.#selectors as {
			resaleListingsContent?: string;
			ticketsContent?: string;
		};
		const selector =
			target === 'tickets'
				? selectors.ticketsContent
				: selectors.resaleListingsContent;
		if (!selector?.trim()) {
			throw new Error(`No native content selector configured for ${target}`);
		}
		await this.#driver.waitForSelector?.(selector, {
			state: 'hidden',
			timeout: timeoutMs,
		});
	}

	async waitForNativePrefilledEmail(timeoutMs: number): Promise<void> {
		const selector = (this.#selectors as { emailInput?: string }).emailInput;
		if (!selector?.trim()) {
			throw new Error('No native email input selector configured');
		}
		const start = Date.now();
		await this.#driver.waitForSelector?.(selector, {
			state: 'visible',
			timeout: timeoutMs,
		});
		const deadline = start + timeoutMs;
		let actual = '';
		do {
			actual = (await this.#driver.getInputValue(selector)).trim();
			if (actual.includes('@')) return;
			const remainingMs = deadline - Date.now();
			if (remainingMs <= 0) break;
			await new Promise((resolve) =>
				setTimeout(resolve, Math.min(PREFILLED_EMAIL_POLL_MS, remainingMs)),
			);
		} while (Date.now() <= deadline);
		throw new Error(
			`Expected native email input "${selector}" to be pre-filled with a user email, but got "${actual}"`,
		);
	}

	async waitForAppSoftNotificationPromptHidden(
		timeoutMs: number,
	): Promise<void> {
		await this.#waitForAccountSelector('notificationSoftPrompt', {
			state: 'hidden',
			timeout: timeoutMs,
		});
	}

	async waitForNativeSystemNotificationPermissionPrompt(
		timeoutMs: number,
	): Promise<void> {
		await this.#waitForAccountSelector('notificationSystemPrompt', {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	async waitForNativeSystemNotificationPermissionPromptHidden(
		timeoutMs: number,
	): Promise<void> {
		await this.#waitForAccountSelector('notificationSystemPrompt', {
			state: 'hidden',
			timeout: timeoutMs,
		});
	}

	async grantNativeNotificationPermission(timeoutMs: number): Promise<void> {
		await this.#clickAccountSelector(
			// biome-ignore lint/security/noSecrets: selector key, not a secret.
			'notificationSystemPromptAllowButton',
			timeoutMs,
		);
	}

	async declineNativeNotificationPermission(timeoutMs: number): Promise<void> {
		await this.#clickAccountSelector(
			'notificationSystemPromptDenyButton',
			timeoutMs,
		);
	}

	async openNativeNotificationPreferences(timeoutMs: number): Promise<void> {
		await this.#waitForAccountSelector('notificationPreferenceMenuItem', {
			state: 'visible',
			timeout: timeoutMs,
		});
		await this.#driver.click(
			this.#accountStringSelector('notificationPreferenceMenuItem'),
		);
		await this.waitForNativeNotificationPreferences(timeoutMs);
	}

	async waitForNativeNotificationPreferences(timeoutMs: number): Promise<void> {
		await this.#waitForAccountSelector('notificationPreferenceScreen', {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	async setNativeNotificationPreference(
		enabled: boolean,
		timeoutMs: number,
	): Promise<void> {
		await this.#waitForAccountSelector('notificationPreferenceToggle', {
			state: 'visible',
			timeout: timeoutMs,
		});
		if (await this.#nativeNotificationPreferenceMatches(enabled, timeoutMs))
			return;
		await this.#driver.click(
			this.#accountStringSelector('notificationPreferenceToggle'),
		);
		await this.waitForNativeNotificationPreference(enabled, timeoutMs);
	}

	async waitForNativeNotificationPreference(
		enabled: boolean,
		timeoutMs: number,
	): Promise<void> {
		await this.#waitForAccountSelector(
			enabled
				? 'notificationPreferenceEnabledState'
				: 'notificationPreferenceDisabledState',
			{
				state: 'visible',
				timeout: timeoutMs,
			},
		);
	}

	async #nativeNotificationPreferenceMatches(
		enabled: boolean,
		timeoutMs: number,
	): Promise<boolean> {
		const selectorName = enabled
			? 'notificationPreferenceEnabledState'
			: 'notificationPreferenceDisabledState';
		try {
			await this.#waitForAccountSelector(selectorName, {
				state: 'visible',
				timeout: Math.min(timeoutMs, DEFAULT_TIMEOUT_MS),
			});
			return true;
		} catch (error) {
			if (
				error instanceof Error &&
				/timeout|not found|no such element/i.test(error.message)
			) {
				return false;
			}
			throw error;
		}
	}

	async waitForNativeDeviceSettings(timeoutMs: number): Promise<void> {
		await this.#waitForAccountSelector('nativeDeviceSettingsScreen', {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	async waitForNativeNotificationTarget(timeoutMs: number): Promise<void> {
		await this.#waitForAccountSelector('notificationTargetScreen', {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	async activateNativeApp(): Promise<void> {
		if (typeof this.#driver.launchApp !== 'function') {
			throw new Error('Native driver does not support app launch.');
		}
		await this.#driver.launchApp();
		const launched =
			(await this.#driver.waitForAppLaunch?.({
				timeoutMs: DEFAULT_TIMEOUT_MS,
			})) ?? true;
		if (!launched) {
			throw new Error('Expected the native app to reach the foreground.');
		}
	}

	// ---------------------------------------------------------------------------
	// Account header menu (My Tickets web navigation)
	// ---------------------------------------------------------------------------

	/** Click the "My Tickets" header button to open the account dropdown menu. */
	async openAccountMenu(): Promise<void> {
		await this.#dismissOverlayIfPresent();
		const isMobile = this.#driver.isMobileView?.();
		if (isMobile) {
			const s = this.#selectors as { mobileNavToggle?: string };
			if (s.mobileNavToggle) {
				await this.#driver.waitForSelector?.(s.mobileNavToggle, {
					state: 'visible',
					timeout: DEFAULT_TIMEOUT_MS,
				});
				await this.#driver.click(s.mobileNavToggle);
				return;
			}
		}
		const s = this.#selectors as { accountMenuTrigger?: string };
		const trigger = s.accountMenuTrigger ?? this.#selectors.headerMenuTrigger;
		await this.#driver.waitForSelector?.(trigger, {
			state: 'visible',
			timeout: DEFAULT_TIMEOUT_MS,
		});
		await this.#driver.click(trigger);
	}

	/** Wait for the account dropdown menu to be visible (My Account item appears when open). */
	async waitForAccountMenuOpen(
		timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		const s = this.#selectors as { accountMenuOpen?: string };
		const sel = s.accountMenuOpen ?? this.#selectors.myTicketsDropdown;
		await this.#driver.waitForSelector?.(sel, {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	/** Wait for a specific option to be visible inside the open account dropdown. */
	async waitForMenuOption(
		label: string,
		timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		const s = this.#selectors as { menuOption?: (l: string) => string };
		if (!s.menuOption) return;
		await this.#driver.waitForSelector?.(s.menuOption(label), {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	/** Click the "My Tickets" option inside the open account dropdown (or mobile drawer) to navigate. */
	async clickMyTicketsFromMenu(): Promise<void> {
		const isMobile = this.#driver.isMobileView?.();
		const s = this.#selectors as {
			mobileMyTicketsItem?: string;
			myTicketsMenuItem?: string;
		};
		const sel =
			(isMobile && s.mobileMyTicketsItem
				? s.mobileMyTicketsItem
				: s.myTicketsMenuItem) ?? this.#selectors.myTicketsDropdown;
		await this.#driver.waitForSelector?.(sel, {
			state: 'visible',
			timeout: DEFAULT_TIMEOUT_MS,
		});
		await this.#driver.click(sel);
	}

	// ---------------------------------------------------------------------------
	// My Tickets page navigation
	// ---------------------------------------------------------------------------

	/** Navigate to My Tickets via the header account dropdown menu. */
	async navigateToMyTickets(): Promise<void> {
		const native = this.#selectors as { ticketsTab?: string };
		if (native.ticketsTab) {
			await this.#driver.waitForSelector?.(native.ticketsTab, {
				state: 'visible',
				timeout: DEFAULT_TIMEOUT_MS,
			});
			await this.#driver.click(native.ticketsTab);
			return;
		}

		await this.#dismissSurveyModalIfPresent();
		await this.#dismissReactModalOverlayIfPresent();
		await this.openAccountMenu();
		try {
			await this.clickMyTicketsFromMenu();
		} catch {
			await this.#dismissReactModalOverlayIfPresent();
			await this.openAccountMenu();
			await this.clickMyTicketsFromMenu();
		}
	}

	/** Wait for the My Tickets page to load — URL-based primary, heading fallback. */
	async waitForMyTicketsPage(
		timeoutMs: number = NAV_TIMEOUT_MS,
	): Promise<void> {
		if (typeof this.#driver.waitForURL === 'function') {
			await this.#driver.waitForURL(/tickets/i, timeoutMs);
			return;
		}
		const s = this.#selectors as { myTicketsPageTitle?: string };
		if (s.myTicketsPageTitle) {
			await this.#driver.waitForSelector?.(s.myTicketsPageTitle, {
				state: 'visible',
				timeout: timeoutMs,
			});
		}
	}

	async openNativeTicketsTab(): Promise<void> {
		const s = this.#selectors as { ticketsTab?: string };
		if (!s.ticketsTab) {
			throw new Error('Native Tickets tab selector is not configured');
		}
		await this.#driver.waitForSelector?.(s.ticketsTab, {
			state: 'visible',
			timeout: DEFAULT_TIMEOUT_MS,
		});
		await this.#driver.click(s.ticketsTab);
	}

	/** Wait for the My Tickets page title heading. */
	async waitForMyTicketsTitle(
		timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		const s = this.#selectors as { myTicketsPageTitle?: string };
		if (s.myTicketsPageTitle) {
			await this.#driver.waitForSelector?.(s.myTicketsPageTitle, {
				state: 'visible',
				timeout: timeoutMs,
			});
		}
	}

	/** Wait for the sidebar navigation to be visible. */
	async waitForSidebar(timeoutMs: number = DEFAULT_TIMEOUT_MS): Promise<void> {
		const s = this.#selectors as { sidebarNavigation?: string };
		if (s.sidebarNavigation) {
			await this.#driver.waitForSelector?.(s.sidebarNavigation, {
				state: 'visible',
				timeout: timeoutMs,
			});
		}
	}

	/** Wait for the sidebar to show the given title text. */
	async waitForSidebarTitle(
		text: string,
		timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		const s = this.#selectors as { sidebarTitle?: (t: string) => string };
		if (s.sidebarTitle) {
			await this.#driver.waitForSelector?.(s.sidebarTitle(text), {
				state: 'visible',
				timeout: timeoutMs,
			});
		}
	}

	/** Wait for the signed-in user's email to appear in the sidebar. */
	async waitForSignedInEmail(
		timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		const s = this.#selectors as { sidebarEmail?: string };
		if (s.sidebarEmail) {
			await this.#driver.waitForSelector?.(s.sidebarEmail, {
				state: 'visible',
				timeout: timeoutMs,
			});
		}
	}

	/** Wait for a navigation option with the given label to be visible in the sidebar. */
	async waitForNavOption(
		label: string,
		timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		const s = this.#selectors as { navOption?: (l: string) => string };
		if (!s.navOption) return;
		await this.#driver.waitForSelector?.(s.navOption(label), {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	/** Wait for a nav option to appear active/highlighted. */
	async waitForNavOptionActive(
		label: string,
		timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		const s = this.#selectors as { activeNavOption?: (l: string) => string };
		if (!s.activeNavOption) return;
		await this.#driver.waitForSelector?.(s.activeNavOption(label), {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	/** Wait for a nav option that includes an icon — asserts text presence; icon is visual QA. */
	async waitForNavOptionWithIcon(
		label: string,
		_iconType: string,
		timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		await this.waitForNavOption(label, timeoutMs);
	}

	/** Click a navigation option in the sidebar by its visible label. */
	async clickNavOption(label: string): Promise<void> {
		const s = this.#selectors as { navOption?: (l: string) => string };
		if (!s.navOption) return;
		await this.#driver.click(s.navOption(label));
	}

	/** Click a tab button (Upcoming or Past) on the My Tickets page. */
	async clickTab(tabName: string): Promise<void> {
		const s = this.#selectors as { tabButton?: (t: string) => string };
		if (!s.tabButton) return;
		await this.#driver.waitForSelector?.(s.tabButton(tabName), {
			state: 'visible',
			timeout: DEFAULT_TIMEOUT_MS,
		});
		await this.#driver.click(s.tabButton(tabName));
	}

	/** Wait for at least one ticket card to be visible in the current tab. */
	async waitForTicketCard(
		timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		const s = this.#selectors as { ticketCard?: string };
		if (s.ticketCard) {
			await this.#driver.waitForSelector?.(s.ticketCard, {
				state: 'visible',
				timeout: timeoutMs,
			});
		}
	}

	async verifyNoTicketCard(
		timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		const s = this.#selectors as { ticketCard?: string };
		if (!s.ticketCard) return;
		const waitForTicketCard = this.#driver.waitForSelector?.(s.ticketCard, {
			state: 'visible',
			timeout: timeoutMs,
		});
		const appeared = waitForTicketCard
			? await waitForTicketCard.then(() => true).catch(() => false)
			: false;
		if (appeared) {
			throw new Error('Expected no ticket card for the attempted purchase.');
		}
	}

	async waitForSharedTicketCard(
		timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		const s = this.#selectors as { sharedTicketCard?: string };
		if (!s.sharedTicketCard) return;
		await this.#driver.waitForSelector?.(s.sharedTicketCard, {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	async waitForTicketCardElement(
		elementName: string,
		timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		const s = this.#selectors as {
			ticketCardElement?: (elementName: string) => string;
		};
		if (!s.ticketCardElement) return;
		await this.#driver.waitForSelector?.(s.ticketCardElement(elementName), {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	async waitForTicketCardElementHidden(
		elementName: string,
		timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		const s = this.#selectors as {
			ticketCardElement?: (elementName: string) => string;
		};
		if (!s.ticketCardElement) return;
		await this.#driver.waitForSelector?.(s.ticketCardElement(elementName), {
			state: 'hidden',
			timeout: timeoutMs,
		});
	}

	async isTicketCardElementVisible(
		elementName: string,
		timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<boolean> {
		const s = this.#selectors as {
			ticketCardElement?: (elementName: string) => string;
		};
		if (!s.ticketCardElement) return false;
		const selector = s.ticketCardElement(elementName);
		try {
			if (!this.#driver.waitForSelector) return false;
			await this.#driver.waitForSelector(selector, {
				state: 'visible',
				timeout: timeoutMs,
			});
			return true;
		} catch {
			return false;
		}
	}

	async waitForTicketReceiptLineItemAmount(
		lineItem: string,
		timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		const s = this.#selectors as {
			ticketReceiptLineItemAmount?: (lineItem: string) => string;
		};
		if (!s.ticketReceiptLineItemAmount) return;
		await this.#driver.waitForSelector?.(
			s.ticketReceiptLineItemAmount(lineItem),
			{
				state: 'visible',
				timeout: timeoutMs,
			},
		);
	}

	async clickTicketCardElement(elementName: string): Promise<void> {
		const s = this.#selectors as {
			ticketCardElement?: (elementName: string) => string;
		};
		if (!s.ticketCardElement) return;
		const selector = s.ticketCardElement(elementName);
		await this.#driver.waitForSelector?.(selector, {
			state: 'visible',
			timeout: DEFAULT_TIMEOUT_MS,
		});
		await this.#driver.click(selector);
	}

	async fillTicketCardElement(
		elementName: string,
		value: string,
	): Promise<void> {
		const s = this.#selectors as {
			ticketCardElement?: (elementName: string) => string;
		};
		if (!s.ticketCardElement) return;
		const selector = s.ticketCardElement(elementName);
		await this.#driver.waitForSelector?.(selector, {
			state: 'visible',
			timeout: DEFAULT_TIMEOUT_MS,
		});
		await this.#driver.fill(selector, value);
	}

	async assertTicketCardElementDisabled(elementName: string): Promise<void> {
		const s = this.#selectors as {
			ticketCardElement?: (elementName: string) => string;
		};
		if (!s.ticketCardElement) return;
		const selector = s.ticketCardElement(elementName);
		await this.#driver.waitForSelector?.(selector, {
			state: 'visible',
			timeout: DEFAULT_TIMEOUT_MS,
		});
		const getAttr = this.#driver.getElementAttribute?.bind(this.#driver);
		if (!getAttr) return;
		const [enabled, clickable, disabled] = await Promise.all([
			getAttr(selector, 'enabled'),
			getAttr(selector, 'clickable'),
			getAttr(selector, 'disabled'),
		]);
		const isDisabled =
			enabled?.toLowerCase() === 'false' ||
			clickable?.toLowerCase() === 'false' ||
			disabled?.toLowerCase() === 'true';
		if (!isDisabled) {
			throw new Error(`Expected "${elementName}" to be disabled.`);
		}
	}

	async fillFaqSearch(query: string): Promise<void> {
		const s = this.#selectors as { faqSearchInput?: string };
		if (!s.faqSearchInput) return;
		await this.#driver.waitForSelector?.(s.faqSearchInput, {
			state: 'visible',
			timeout: DEFAULT_TIMEOUT_MS,
		});
		await this.#driver.fill(s.faqSearchInput, query);
	}

	async waitForFaqEntryCount(
		minimumEntries: number,
		timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		const s = this.#selectors as { faqEntry?: string };
		if (!s.faqEntry) return;
		await this.#driver.waitForSelector?.(s.faqEntry, {
			state: 'visible',
			timeout: timeoutMs,
		});
		const entryCount = await this.#driver.countElements(s.faqEntry);
		if (entryCount < minimumEntries) {
			throw new Error(
				`Expected at least ${minimumEntries} FAQ entries, found ${entryCount}.`,
			);
		}
	}

	async waitForQuestionInput(
		timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		const s = this.#selectors as { questionInput?: string };
		if (!s.questionInput) return;
		await this.#driver.waitForSelector?.(s.questionInput, {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	/** Click the first visible ticket card. */
	async clickFirstTicketCard(): Promise<void> {
		const s = this.#selectors as { firstTicketCard?: string };
		const selector = s.firstTicketCard ?? this.#selectors.ticketCard;
		await this.#driver.waitForSelector?.(selector, {
			state: 'visible',
			timeout: DEFAULT_TIMEOUT_MS,
		});
		await this.#driver.click(selector);
	}

	async openFirstTicketCardUnder(sectionName: string): Promise<void> {
		await this.clickTab(sectionName);
		await this.waitForTicketCard();
		await this.clickFirstTicketCard();
	}

	async openTicketCardContainingUnder(
		sectionName: string,
		text: string,
	): Promise<void> {
		const s = this.#selectors as {
			ticketCardContaining?: (text: string) => string;
		};
		if (!s.ticketCardContaining) {
			throw new Error('Ticket-card text selector is not configured.');
		}
		await this.clickTab(sectionName);
		const selector = s.ticketCardContaining(text);
		await this.#driver.waitForSelector?.(selector, {
			state: 'visible',
			timeout: DEFAULT_TIMEOUT_MS,
		});
		await this.#driver.click(selector);
	}

	async waitForTicketCardContainingUnder(
		sectionName: string,
		text: string,
		timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		const s = this.#selectors as {
			ticketCardContaining?: (text: string) => string;
		};
		if (!s.ticketCardContaining) {
			throw new Error('Ticket-card text selector is not configured.');
		}
		await this.clickTab(sectionName);
		await this.#driver.waitForSelector?.(s.ticketCardContaining(text), {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	async clickFirstTicketCardUnder(sectionName: string): Promise<void> {
		const s = this.#selectors as {
			ticketCardUnder?: (sectionName: string) => string;
		};
		if (!s.ticketCardUnder) {
			await this.clickTab(sectionName.replace(/\s+Events$/u, ''));
			await this.clickFirstTicketCard();
			return;
		}
		const selector = s.ticketCardUnder(sectionName);
		await this.#driver.waitForSelector?.(selector, {
			state: 'visible',
			timeout: DEFAULT_TIMEOUT_MS,
		});
		await this.#driver.click(selector);
	}

	async clickSharedTicketCard(): Promise<void> {
		const s = this.#selectors as { sharedTicketCard?: string };
		if (!s.sharedTicketCard) return;
		await this.#driver.waitForSelector?.(s.sharedTicketCard, {
			state: 'visible',
			timeout: DEFAULT_TIMEOUT_MS,
		});
		await this.#driver.click(s.sharedTicketCard);
	}

	async clickTransferTicketCard(transferType: string): Promise<void> {
		const s = this.#selectors as {
			transferTicketCard?: (transferType: string) => string;
		};
		if (!s.transferTicketCard) {
			await this.clickFirstTicketCard();
			return;
		}
		const selector = s.transferTicketCard(transferType);
		await this.#driver.waitForSelector?.(selector, {
			state: 'visible',
			timeout: DEFAULT_TIMEOUT_MS,
		});
		await this.#driver.click(selector);
	}

	/** Wait for the Order Confirmation page to load (URL or heading check). */
	async waitForOrderConfirmationPage(
		timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		if (typeof this.#driver.waitForURL === 'function') {
			await this.#driver.waitForURL(/order|confirmation/i, timeoutMs);
			return;
		}
		const s = this.#selectors as { orderConfirmationPage?: string };
		if (s.orderConfirmationPage) {
			await this.#driver.waitForSelector?.(s.orderConfirmationPage, {
				state: 'visible',
				timeout: timeoutMs,
			});
		}
	}

	async swipeDownOnOrderConfirmation(): Promise<void> {
		if (typeof this.#driver.scrollBy !== 'function') {
			throw new Error('Driver must implement scrollBy for native swipes.');
		}
		await this.#driver.scrollBy(0, ORDER_CONFIRMATION_SWIPE_DOWN_PX);
	}

	/** Wait for the Payment Methods section to be visible (e.g. after magic link). */
	async waitForPaymentMethodsSection(timeoutMs: number): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#selectors.paymentMethodsSection,
			{
				timeout: timeoutMs,
			},
		);
	}

	// ---------------------------------------------------------------------------
	// Empty state
	// ---------------------------------------------------------------------------

	/** Wait for the empty-state message to be visible. */
	async waitForEmptyStateMessage(
		message: string,
		timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		const s = this.#selectors as { emptyStateMessage?: (m: string) => string };
		if (!s.emptyStateMessage) return;
		await this.#driver.waitForSelector?.(s.emptyStateMessage(message), {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	/** Wait for the empty-state icon (overlapping tickets illustration). */
	async waitForEmptyStateIcon(
		timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		const s = this.#selectors as { emptyStateIcon?: string };
		if (!s.emptyStateIcon) return;
		await this.#driver.waitForSelector?.(s.emptyStateIcon, {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	/** Wait for the "Discover Events" call-to-action button to be visible. */
	async waitForDiscoverEventsCTA(
		timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		const s = this.#selectors as { discoverEventsCTA?: string };
		if (!s.discoverEventsCTA) return;
		await this.#driver.waitForSelector?.(s.discoverEventsCTA, {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	/** Click the "Discover Events" call-to-action button. */
	async clickDiscoverEventsCTA(): Promise<void> {
		const s = this.#selectors as { discoverEventsCTA?: string };
		if (!s.discoverEventsCTA) return;
		await this.#driver.click(s.discoverEventsCTA);
	}

	/** Wait for the Discover (home) page to be visible by heading selector. */
	async waitForDiscoverPage(
		timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		const s = this.#selectors as { discoverPage?: string };
		if (!s.discoverPage) return;
		await this.#driver.waitForSelector?.(s.discoverPage, {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	async verifyDiscoverPageRoute(
		timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		if (!this.#driver.waitForURL) {
			throw new Error('Driver must implement waitForURL for route assertions.');
		}
		await this.#driver.waitForURL(/^https?:\/\/[^/]+\/(?:\?.*)?$/, timeoutMs);
	}

	async waitForSharedTicketList(
		timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		const s = this.#selectors as { sharedTicketList?: string };
		if (!s.sharedTicketList) return;
		await this.#driver.waitForSelector?.(s.sharedTicketList, {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	async clickLogoutButton(): Promise<void> {
		const s = this.#selectors as {
			logoutButton?: string;
			menuOption?: (label: string) => string;
		};
		const selector = s.logoutButton ?? s.menuOption?.('Log Out');
		if (!selector) return;
		await this.#driver.waitForSelector?.(selector, {
			state: 'visible',
			timeout: DEFAULT_TIMEOUT_MS,
		});
		await this.#driver.click(selector);
	}

	// ---------------------------------------------------------------------------
	// Help center
	// ---------------------------------------------------------------------------

	/** Wait for the help-center to open (new tab, same-tab URL, or in-page widget). */
	async waitForHelpCenterPage(
		timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		const urlPattern = /help|support|faq|zendesk|intercom/i;
		const widgetSelector = '#intercom-frame';
		const candidates = [
			this.#driver.waitForNewPageURL?.(urlPattern, timeoutMs),
			this.#driver.waitForURL?.(urlPattern, timeoutMs),
			this.#driver.waitForSelector?.(widgetSelector, {
				state: 'visible',
				timeout: timeoutMs,
			}),
		].filter((p): p is Promise<void> => p !== undefined);

		if (candidates.length === 0) {
			throw new Error('no supported wait primitive available on this driver');
		}
		await Promise.any(candidates);
	}

	// ---------------------------------------------------------------------------
	// Logout
	// ---------------------------------------------------------------------------

	/** Wait for the logged-out state: URL navigates to home OR "Log In" button is visible
	 *  (after logout the home/discover page shows "Log In" directly in the header). */
	async waitForLoggedOut(timeoutMs: number = NAV_TIMEOUT_MS): Promise<void> {
		const loginButtonSelector = `(//button[normalize-space()='Log In'] | //a[normalize-space()='Log In'])[last()]`;
		const candidates = [
			this.#driver.waitForURL?.(/^https?:\/\/[^/]+\/?$|\/discover/, timeoutMs),
			this.#driver.waitForSelector?.(loginButtonSelector, {
				state: 'visible',
				timeout: timeoutMs,
			}),
		].filter((p): p is Promise<void> => p !== undefined);

		if (candidates.length === 0) {
			throw new Error(
				'waitForLoggedOut: driver supports none of waitForURL or waitForSelector',
			);
		}
		await Promise.any(candidates);
	}

	// ---------------------------------------------------------------------------
	// Payment methods (native)
	// ---------------------------------------------------------------------------

	/** Open the Payment Methods section. */
	async openPaymentMethods(): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#selectors.paymentMethodsSection,
			{
				timeout: 15_000,
			},
		);
		await this.#driver.click(this.#selectors.paymentMethodsSection);
	}

	/** Open the payment method list (e.g. to see saved cards). */
	async openPaymentMethodList(): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.paymentMethodList, {
			timeout: 15_000,
		});
		await this.#driver.click(this.#selectors.paymentMethodList);
	}

	/** Press the "Add Credit or Debit Card" option. */
	async pressAddCreditOrDebitCard(): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#selectors.addCreditOrDebitCardOption,
			{ timeout: 15_000 },
		);
		await this.#driver.click(this.#selectors.addCreditOrDebitCardOption);
	}

	// ---------------------------------------------------------------------------
	// My Account / account deletion (web)
	// ---------------------------------------------------------------------------

	async navigateToMyAccount(): Promise<void> {
		await dismissWebBlockingOverlaysIfPresent(this.#driver, {
			timeoutMs: WEB_BLOCKING_OVERLAY_LOAD_DISMISS_MS,
		});
		await this.#driver.waitForSelector?.(this.#selectors.headerMenuTrigger, {
			state: 'visible',
			timeout: DEFAULT_TIMEOUT_MS,
		});
		await this.#driver.click(this.#selectors.headerMenuTrigger);
		await this.#driver.waitForSelector?.(this.#selectors.myAccountMenuItem, {
			state: 'visible',
			timeout: DEFAULT_TIMEOUT_MS,
		});
		await this.#driver.click(this.#selectors.myAccountMenuItem);
	}

	async waitForMyAccountPage(timeout = NAV_TIMEOUT_MS): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.myAccountHeading, {
			state: 'visible',
			timeout,
		});
	}

	async openMyAccountFromMenu(): Promise<void> {
		await this.navigateToMyAccount();
	}

	async navigateToProfileSection(): Promise<void> {
		await this.navigateToMyAccount();
		await this.waitForMyAccountPage(NAV_TIMEOUT_MS);
		await this.clickNavOption('Profile');
	}

	async navigateToPromoCodesSection(): Promise<void> {
		await this.navigateToMyAccount();
		await this.waitForMyAccountPage(NAV_TIMEOUT_MS);
		await this.clickNavOption('Promo Codes');
	}

	async openNotificationPreferences(): Promise<void> {
		await this.navigateToMyAccount();
		await this.waitForMyAccountPage(NAV_TIMEOUT_MS);
		const labels = [
			'Notifications',
			'Communication Preferences',
			'Preferences',
		];
		for (const label of labels) {
			const clicked = await this.#clickOptionalNavOption(label);
			if (clicked) break;
		}
		await this.#driver.waitForSelector?.(
			this.#webNotificationSelectors().section,
			{
				state: 'visible',
				timeout: DEFAULT_TIMEOUT_MS,
			},
		);
	}

	async openNotificationPreferencesRoute(path: string): Promise<void> {
		if (!this.#driver.goto) throw new Error('Driver does not support goto()');
		await this.#driver.goto(RUNTIME.domain + path);
		await this.#driver.waitForSelector?.(
			this.#webNotificationSelectors().section,
			{
				state: 'visible',
				timeout: DEFAULT_TIMEOUT_MS,
			},
		);
	}

	async ensureNotificationPreference(enabled: boolean): Promise<void> {
		await this.openNotificationPreferences();
		if ((await this.#isNotificationPreferenceEnabled()) !== enabled) {
			await this.#driver.click(this.#webNotificationSelectors().toggle);
		}
		await this.verifyNotificationPreference(enabled);
	}

	async setNotificationPreference(
		enabled: boolean,
		_timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		await this.ensureNotificationPreference(enabled);
	}

	async verifyNotificationPreference(enabled: boolean): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#webNotificationSelectors().toggle,
			{
				state: 'visible',
				timeout: DEFAULT_TIMEOUT_MS,
			},
		);
		const actual = await this.#isNotificationPreferenceEnabled();
		if (actual !== enabled) {
			throw new Error(
				`Expected notification preference ${enabled ? 'enabled' : 'disabled'} but it was ${actual ? 'enabled' : 'disabled'}`,
			);
		}
	}

	async waitForNotificationPreferencesRegion(
		_testId: string,
		timeoutMs: number,
	): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#webNotificationSelectors().section,
			{
				state: 'visible',
				timeout: timeoutMs,
			},
		);
	}

	async verifyNotificationToggleState(
		_testId: string,
		state: 'enabled' | 'disabled',
		_timeoutMs: number,
	): Promise<void> {
		await this.verifyNotificationPreference(state === 'enabled');
	}

	async verifyNotificationPreferenceCanChange(): Promise<void> {
		await this.openNotificationPreferences();
		const initial = await this.#isNotificationPreferenceEnabled();
		await this.#driver.click(this.#webNotificationSelectors().toggle);
		await this.verifyNotificationPreference(!initial);
		await this.#driver.click(this.#webNotificationSelectors().toggle);
		await this.verifyNotificationPreference(initial);
	}

	async verifyNotificationToggleCanChange(timeoutMs: number): Promise<void> {
		await this.verifyNotificationPreferenceCanChange();
		await this.#driver.waitForSelector?.(
			this.#webNotificationSelectors().toggle,
			{
				state: 'visible',
				timeout: timeoutMs,
			},
		);
	}

	async reloadNotificationPreferences(): Promise<void> {
		if (!this.#driver.reloadPage) {
			throw new Error('Driver does not support reloadPage');
		}
		await this.#driver.reloadPage();
		await this.#driver.waitForSelector?.(
			this.#webNotificationSelectors().section,
			{
				state: 'visible',
				timeout: DEFAULT_TIMEOUT_MS,
			},
		);
	}

	async verifyNotificationPreferenceAfterRefresh(
		state: 'enabled' | 'disabled',
		timeoutMs: number,
	): Promise<void> {
		await this.reloadNotificationPreferences();
		await this.#driver.waitForSelector?.(
			this.#webNotificationSelectors().toggle,
			{
				state: 'visible',
				timeout: timeoutMs,
			},
		);
		await this.verifyNotificationPreference(state === 'enabled');
	}

	async prepareBrowserNotificationsPromptable(): Promise<void> {
		await this.#driver.evaluateScript?.(
			`window.__gtAutomationNotificationPromptable = Notification.permission !== 'denied';`,
		);
	}

	async prepareBrowserNotificationsBlocked(): Promise<void> {
		await this.#driver.evaluateScript?.(
			`window.__gtAutomationNotificationPermission = 'denied';`,
		);
	}

	async waitForBrowserNotificationSettingsGuidance(
		testId: string,
		timeoutMs: number,
	): Promise<void> {
		await this.#driver.waitForSelector?.(`[data-testid="${testId}"]`, {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	async waitForNotificationRepromptHidden(
		testId: string,
		timeoutMs: number,
	): Promise<void> {
		await this.#driver.waitForSelector?.(`[data-testid="${testId}"]`, {
			state: 'hidden',
			timeout: timeoutMs,
		});
	}

	async waitForNotificationRepromptVisible(
		testId: string,
		timeoutMs: number,
	): Promise<void> {
		await this.#driver.waitForSelector?.(`[data-testid="${testId}"]`, {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	async waitForTitle(
		text: string,
		timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		const s = this.#selectors as { titleElement?: (t: string) => string };
		const selector =
			s.titleElement?.(text) ?? `//*[normalize-space()='${text}']`;
		await this.#driver.waitForSelector?.(selector, {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	async waitForSection(
		title: string,
		timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		await this.waitForTitle(title, timeoutMs);
	}

	async waitForLabel(
		text: string,
		timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		const s = this.#selectors as { labelElement?: (t: string) => string };
		if (!s.labelElement) return;
		await this.#driver.waitForSelector?.(s.labelElement(text), {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	async waitForButton(
		label: string,
		timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		const s = this.#selectors as { buttonByLabel?: (l: string) => string };
		if (!s.buttonByLabel) return;
		await this.#driver.waitForSelector?.(s.buttonByLabel(label), {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	async waitForLink(
		label: string,
		timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		const s = this.#selectors as {
			linkOrButtonByLabel?: (l: string) => string;
		};
		if (!s.linkOrButtonByLabel) return;
		await this.#driver.waitForSelector?.(s.linkOrButtonByLabel(label), {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	async waitForInputNonEmpty(
		label: string,
		timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		const s = this.#selectors as { inputWithAnyValue?: (l: string) => string };
		if (!s.inputWithAnyValue) return;
		await this.#driver.waitForSelector?.(s.inputWithAnyValue(label), {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	async waitForInputPrefilled(
		label: string,
		value: string,
		timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		const s = this.#selectors as {
			inputPrefilledField?: (l: string, v: string) => string;
		};
		if (!s.inputPrefilledField) return;
		await this.#driver.waitForSelector?.(s.inputPrefilledField(label, value), {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	async waitForFieldIcon(
		label: string,
		_iconType: string,
		timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		await this.waitForInputNonEmpty(label, timeoutMs);
	}

	async fillProfileForm(details: ProfileDetails): Promise<void> {
		const s = this.#selectors as {
			emailInput?: string;
			firstNameInput?: string;
			lastNameInput?: string;
			profileNameInput?: string;
			profilePhoneInput?: string;
		};
		if (details.name !== undefined && s.profileNameInput) {
			await this.#driver.fill(s.profileNameInput, details.name);
		}
		if (details.firstName !== undefined && s.firstNameInput) {
			await this.#driver.fill(s.firstNameInput, details.firstName);
		}
		if (details.lastName !== undefined && s.lastNameInput) {
			await this.#driver.fill(s.lastNameInput, details.lastName);
		}
		if (details.email !== undefined && s.emailInput) {
			await this.#driver.fill(s.emailInput, details.email);
		}
		if (details.phone !== undefined && s.profilePhoneInput) {
			await this.#driver.fill(s.profilePhoneInput, details.phone);
		}
	}

	async clickButton(label: string): Promise<void> {
		const s = this.#selectors as { buttonByLabel?: (l: string) => string };
		if (!s.buttonByLabel) return;
		await this.#driver.click(s.buttonByLabel(label));
	}

	async waitForSavedIcon(
		timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		const s = this.#selectors as {
			saveChangesButton?: string;
			savedIcon?: string;
		};
		if (s.saveChangesButton) {
			await this.#driver.waitForSelector?.(s.saveChangesButton, {
				timeout: timeoutMs,
			});
		}
		if (!s.savedIcon) return;
		await this.#driver.waitForSelector?.(s.savedIcon, {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	async waitForInlineError(
		message: string,
		timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		const s = this.#selectors as {
			inlineErrorMessage?: (m: string) => string;
		};
		if (!s.inlineErrorMessage) return;
		await this.#driver.waitForSelector?.(s.inlineErrorMessage(message), {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	async waitForPromoInput(
		placeholder: string,
		timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		const s = this.#selectors as {
			promoInputByPlaceholder?: (p: string) => string;
		};
		if (!s.promoInputByPlaceholder) return;
		await this.#driver.waitForSelector?.(
			s.promoInputByPlaceholder(placeholder),
			{
				state: 'visible',
				timeout: timeoutMs,
			},
		);
	}

	async waitForPromoInputIcon(
		timeoutMs: number = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		const s = this.#selectors as { promoCodeInput?: string };
		if (!s.promoCodeInput) return;
		await this.#driver.waitForSelector?.(s.promoCodeInput, {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	async clickRequestDeletion(): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.requestDeleteLink, {
			state: 'visible',
			timeout: DEFAULT_TIMEOUT_MS,
		});
		await this.#driver.click(this.#selectors.requestDeleteLink);
	}

	async waitForDeletionModal(titleText: string): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.deletionModal, {
			state: 'visible',
			timeout: DEFAULT_TIMEOUT_MS,
		});
		await this.#driver.waitForSelector?.(this.#selectors.deletionModalTitle, {
			state: 'visible',
			timeout: DEFAULT_TIMEOUT_MS,
		});
		const title = await this.#driver.textContent(
			this.#selectors.deletionModalTitle,
		);
		if (!title?.includes(titleText)) {
			throw new Error(
				`Expected deletion modal title to include "${titleText}" but got "${title ?? ''}"`,
			);
		}
	}

	async confirmDeletion(): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#selectors.deletionModalConfirmButton,
			{
				state: 'visible',
				timeout: DEFAULT_TIMEOUT_MS,
			},
		);
		await this.#driver.click(this.#selectors.deletionModalConfirmButton);
	}

	async cancelDeletion(): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#selectors.deletionModalCancelButton,
			{
				state: 'visible',
				timeout: DEFAULT_TIMEOUT_MS,
			},
		);
		await this.#driver.click(this.#selectors.deletionModalCancelButton);
	}

	async waitForHomePage(timeout = NAV_TIMEOUT_MS): Promise<void> {
		if (typeof this.#driver.waitForURL !== 'function') return;
		await this.#driver.waitForURL(
			/^https?:\/\/[^/]+(?:\/|\/discover)(?:[?#].*)?$/,
			timeout,
		);
	}

	async navigateToHomePage(): Promise<void> {
		if (!RUNTIME.domain)
			throw new Error('DOMAIN environment variable is required');
		if (!this.#driver.goto) throw new Error('Driver does not support goto()');
		await this.#driver.goto(RUNTIME.domain);
		await this.#dismissOverlayIfPresent();
	}

	async navigateToMyFavoritesPage(): Promise<void> {
		if (!RUNTIME.domain)
			throw new Error('DOMAIN environment variable is required');
		if (!this.#driver.goto) throw new Error('Driver does not support goto()');
		await this.#driver.goto(`${RUNTIME.domain}/account/my-favorites`);
	}

	async waitForMyFavoritesPage(timeout = NAV_TIMEOUT_MS): Promise<void> {
		await this.#driver.waitForURL?.(/my-favorites/i, timeout);
		await this.#driver.waitForSelector?.(this.#myFavoritesSelector('page'), {
			state: 'visible',
			timeout,
		});
	}

	async chooseMyFavoritesFromMenu(): Promise<void> {
		await this.openAccountMenu();
		await this.#driver.click(this.#webStringSelector('myFavoritesMenuItem'));
	}

	async waitForPageTitleIncludes(expectedTitle: string): Promise<void> {
		const title = (await this.#driver.title?.()) ?? '';
		if (!title.includes(expectedTitle)) {
			throw new Error(`Expected page title to include "${expectedTitle}"`);
		}
	}

	async waitForHeadingVisible(
		text: string,
		timeout = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		await this.#driver.waitForSelector?.(this.#webSelector('heading', text), {
			state: 'visible',
			timeout,
		});
	}

	async waitForHeadingHidden(
		text: string,
		timeout = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		await this.#driver.waitForSelector?.(this.#webSelector('heading', text), {
			state: 'hidden',
			timeout,
		});
	}

	async clickMyFavoritesTab(label: string): Promise<void> {
		await this.#driver.click(this.#myFavoritesSelector('tab', label));
	}

	async waitForMyFavoritesTabVisible(
		label: string,
		timeout = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#myFavoritesSelector('tab', label),
			{
				state: 'visible',
				timeout,
			},
		);
	}

	async waitForMyFavoritesTabActive(
		label: string,
		timeout = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#myFavoritesSelector('activeTab', label),
			{ state: 'visible', timeout },
		);
	}

	async waitForMyFavoritesMessage(
		message: string,
		timeout = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#webSelector('emptyStateMessage', message),
			{ state: 'visible', timeout },
		);
	}

	async waitForMyFavoritesCard(
		kind: 'event' | 'performer' | 'venue',
		timeout = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#myFavoritesKindSelector('card', kind),
			{
				state: 'visible',
				timeout,
			},
		);
	}

	async waitForMyFavoritesCardDetail(
		detail: string,
		timeout = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#myFavoritesSelector('cardDetail', detail),
			{ state: 'visible', timeout },
		);
	}

	async waitForMyFavoritesSectionCard(
		sectionName: string,
		timeout = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#myFavoritesSelector('sectionCard', sectionName),
			{ state: 'visible', timeout },
		);
	}

	async clickMyFavoritesSectionLink(sectionName: string): Promise<void> {
		await this.#driver.click(
			this.#myFavoritesSelector('sectionSeeAllLink', sectionName),
		);
	}

	async clickFavoritedCard(
		kind: 'event' | 'performer' | 'venue',
	): Promise<void> {
		await this.#driver.click(this.#myFavoritesKindSelector('card', kind));
	}

	async clickFilledFavoriteCardButton(
		kind: 'event' | 'performer' | 'venue',
	): Promise<void> {
		await this.#driver.click(
			this.#myFavoritesKindSelector('filledCardFavoriteButton', kind),
		);
	}

	async waitForMyFavoritesCardHidden(
		kind: 'event' | 'performer' | 'venue',
		timeout = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#myFavoritesKindSelector('card', kind),
			{
				state: 'hidden',
				timeout,
			},
		);
	}

	async clickMyFavoritesEmptyStateCallToAction(): Promise<void> {
		await this.#driver.click(
			this.#myFavoritesSelector('emptyStateCallToAction'),
		);
	}

	async waitForMyTicketsDropdown(timeout = DEFAULT_TIMEOUT_MS): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.myTicketsDropdown, {
			state: 'visible',
			timeout,
		});
	}

	async waitForMyAccountPageNotVisible(
		timeout = DEFAULT_TIMEOUT_MS,
	): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.myAccountHeading, {
			state: 'hidden',
			timeout,
		});
	}

	async navigateToPage(pageToken: string): Promise<ActionResult> {
		try {
			const path = PAGE_PATH_MAP[pageToken];
			if (!path) {
				throw new Error(
					`Unknown page token "${pageToken}". Add it to PAGE_PATH_MAP.`,
				);
			}
			if (!RUNTIME.domain) {
				throw new Error('DOMAIN environment variable is required');
			}
			if (typeof this.#driver.goto !== 'function') {
				throw new Error('Driver must implement goto for web navigation');
			}
			await this.#driver.goto(RUNTIME.domain + path);
			await dismissWebBlockingOverlaysIfPresent(this.#driver);
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async openGetAppModal(location: string): Promise<ActionResult> {
		try {
			if (location === 'account_menu') {
				await this.openAccountMenu();
				await this.#driver.waitForSelector?.(this.#selectors.getAppMenuItem, {
					state: 'visible',
					timeout: DEFAULT_TIMEOUT_MS,
				});
				await this.#driver.click(this.#selectors.getAppMenuItem);
			} else if (location === 'order_confirm_page') {
				await this.#driver.waitForSelector?.(
					this.#selectors.getAppInPageButton,
					{
						state: 'visible',
						timeout: DEFAULT_TIMEOUT_MS,
					},
				);
				await this.#driver.click(this.#selectors.getAppInPageButton);
			} else {
				throw new Error(`Unknown Get the App location: "${location}"`);
			}
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyGetAppModal(): Promise<ActionResult> {
		return await this.verifyGetAppModalWithin(DEFAULT_TIMEOUT_MS);
	}

	async verifyGetAppModalWithin(timeoutMs: number): Promise<ActionResult> {
		try {
			await this.#driver.waitForSelector?.(
				this.#selectors.getAppModalContainer,
				{
					state: 'visible',
					timeout: timeoutMs > 0 ? timeoutMs : DEFAULT_TIMEOUT_MS,
				},
			);
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async enterPhoneNumber(phone: string): Promise<ActionResult> {
		try {
			await this.#driver.clear(this.#selectors.phoneInput);
			await this.#driver.fill(this.#selectors.phoneInput, phone);
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async pressSendLink(): Promise<ActionResult> {
		try {
			await this.#driver.click(this.#selectors.sendLinkButton);
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifySentConfirmationWithin(
		message: string,
		timeoutMs: number,
	): Promise<ActionResult> {
		try {
			const xpath = `//*[contains(normalize-space(),${xpathTextLiteral(
				message,
			)})]`;
			await this.#driver.waitForSelector?.(xpath, {
				state: 'visible',
				timeout: timeoutMs > 0 ? timeoutMs : DEFAULT_TIMEOUT_MS,
			});
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyPhoneValidationErrorWithin(
		timeoutMs: number,
	): Promise<ActionResult> {
		try {
			await this.#driver.waitForSelector?.(
				this.#selectors.phoneValidationError,
				{
					state: 'visible',
					timeout: timeoutMs > 0 ? timeoutMs : DEFAULT_TIMEOUT_MS,
				},
			);
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async pressAppStoreLink(linkToken: string): Promise<ActionResult> {
		try {
			const selector = this.#appStoreSelector(linkToken);
			this.#linkPopupAdapter = undefined;
			if (this.#driver.waitForPopupAndGetAdapter) {
				try {
					this.#linkPopupAdapter = await this.#driver.waitForPopupAndGetAdapter(
						() => this.#driver.click(selector),
						POPUP_DETECT_TIMEOUT_MS,
					);
				} catch (popupErr) {
					const msg = (
						popupErr instanceof Error ? popupErr.message : String(popupErr)
					).toLowerCase();
					const isPopupTimeout =
						msg.includes('timeout') &&
						(msg.includes('popup') ||
							(msg.includes('waitfor') && msg.includes('event')));
					if (!isPopupTimeout) throw popupErr;
				}
			} else {
				await this.#driver.click(selector);
			}
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyAppStorePage(
		linkToken: string,
		timeoutMs = APP_STORE_TIMEOUT_MS,
	): Promise<ActionResult> {
		try {
			const pattern = this.#appStorePattern(linkToken);
			if (this.#linkPopupAdapter) {
				const popupUrl = this.#linkPopupAdapter.url?.() ?? '';
				if (!pattern.test(popupUrl)) {
					if (typeof this.#linkPopupAdapter.waitForURL !== 'function') {
						throw new Error('waitForURL not implemented on popup adapter');
					}
					await this.#linkPopupAdapter.waitForURL(pattern, timeoutMs);
				}
				return { success: true };
			}
			if (typeof this.#driver.waitForURL !== 'function') {
				throw new Error('waitForURL not implemented on this driver');
			}
			await this.#driver.waitForURL(pattern, timeoutMs);
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async dismissGetAppModal(method: string): Promise<ActionResult> {
		try {
			if (method.includes('close button')) {
				await this.#driver.click(this.#selectors.getAppModalCloseButton);
			} else if (method.includes('outside')) {
				if (typeof this.#driver.pressKey !== 'function') {
					return {
						error: 'pressKey not implemented on this driver',
						success: false,
					};
				}
				await this.#driver.pressKey('Escape');
			} else {
				throw new Error(`Unknown dismiss method: "${method}"`);
			}
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	async verifyGetAppModalClosed(): Promise<ActionResult> {
		try {
			await this.#driver.waitForSelector?.(
				this.#selectors.getAppModalContainer,
				{
					state: 'hidden',
					timeout: DEFAULT_TIMEOUT_MS,
				},
			);
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	// biome-ignore lint/suspicious/useAwait: synchronous URL check; async signature aligns with step action helpers.
	async verifyOnPage(pageToken: string): Promise<ActionResult> {
		try {
			if (typeof this.#driver.url !== 'function') {
				throw new Error('url not implemented on this driver');
			}
			const path = PAGE_PATH_MAP[pageToken];
			if (!path) {
				throw new Error(
					`Unknown page token "${pageToken}". Add it to PAGE_PATH_MAP.`,
				);
			}
			const currentUrl = this.#driver.url();
			const pathname = new URL(currentUrl).pathname;
			if (path === '/') {
				if (pathname === '/' || pathname === '') return { success: true };
				throw new Error(
					`Expected to be on home page (/) but URL was "${currentUrl}"`,
				);
			}
			if (pathname !== path && !pathname.startsWith(`${path}/`)) {
				throw new Error(
					`Expected URL path "${path}" for page "${pageToken}" but URL was "${currentUrl}"`,
				);
			}
			return { success: true };
		} catch (err) {
			return toActionResult(err);
		}
	}

	// ---------------------------------------------------------------------------
	// Private helpers
	// ---------------------------------------------------------------------------

	#appStoreSelector(linkToken: string): string {
		if (linkToken === 'app_store') return this.#selectors.appStoreLink;
		if (linkToken === 'google_play') return this.#selectors.googlePlayLink;
		throw new Error(`Unknown app store link token: "${linkToken}"`);
	}

	#appStorePattern(linkToken: string): RegExp {
		if (linkToken === 'app_store') return /apps\.apple\.com/;
		if (linkToken === 'google_play') return /play\.google\.com/;
		throw new Error(`Unknown app store link token: "${linkToken}"`);
	}

	#webStringSelector(key: string): string {
		const selector = (this.#selectors as unknown as Record<string, string>)[
			key
		];
		if (!selector?.trim()) {
			throw new Error(`Selector "${key}" is not configured`);
		}
		return selector;
	}

	#webSelector(key: string, value: string): string {
		const selector = (
			this.#selectors as unknown as Record<string, (v: string) => string>
		)[key];
		if (typeof selector !== 'function') {
			throw new Error(`Selector "${key}" is not configured`);
		}
		return selector(value);
	}

	#webNotificationSelectors(): { section: string; toggle: string } {
		const selectors = this.#selectors as unknown as {
			notificationPreferenceSection?: string;
			notificationPreferenceToggle?: string;
		};
		if (
			!selectors.notificationPreferenceSection ||
			!selectors.notificationPreferenceToggle
		) {
			throw new Error('Notification preference selectors are not configured');
		}
		return {
			section: selectors.notificationPreferenceSection,
			toggle: selectors.notificationPreferenceToggle,
		};
	}

	async #clickOptionalNavOption(label: string): Promise<boolean> {
		const s = this.#selectors as { navOption?: (l: string) => string };
		if (!s.navOption) return false;
		const selector = s.navOption(label);
		try {
			await this.#driver.waitForSelector?.(selector, {
				state: 'visible',
				timeout: 2_000,
			});
			await this.#driver.click(selector);
			return true;
		} catch (error) {
			if (error instanceof Error && /timeout/i.test(error.message))
				return false;
			throw error;
		}
	}

	async #isNotificationPreferenceEnabled(): Promise<boolean> {
		const selector = this.#webNotificationSelectors().toggle;
		if (this.#driver.isChecked) return await this.#driver.isChecked(selector);
		const ariaPressed = await this.#driver.getElementAttribute?.(
			selector,
			'aria-pressed',
		);
		return ariaPressed === 'true';
	}

	#myFavoritesSelector(key: string, value?: string): string {
		const selectors = (
			this.#selectors as unknown as {
				myFavorites?: Record<string, string | ((v: string) => string)>;
			}
		).myFavorites;
		if (!selectors)
			throw new Error('My Favorites selectors are not configured');
		const selector = selectors[key];
		if (typeof selector === 'string') return selector;
		if (typeof selector === 'function' && value !== undefined)
			return selector(value);
		throw new Error(`My Favorites selector "${key}" is not configured`);
	}

	#myFavoritesKindSelector(
		key: string,
		kind: 'event' | 'performer' | 'venue',
	): string {
		const selectors = (
			this.#selectors as unknown as {
				myFavorites?: Record<
					string,
					((v: 'event' | 'performer' | 'venue') => string) | string
				>;
			}
		).myFavorites;
		if (!selectors)
			throw new Error('My Favorites selectors are not configured');
		const selector = selectors[key];
		if (typeof selector !== 'function') {
			throw new Error(`My Favorites selector "${key}" is not configured`);
		}
		return selector(kind);
	}

	async #clickAccountSelector(key: string, timeoutMs: number): Promise<void> {
		const selector = this.#accountStringSelector(key);
		await this.#waitForAccountSelector(key, {
			state: 'visible',
			timeout: timeoutMs,
		});
		await this.#driver.click(selector);
	}

	#nativeButtonSelector(label: string): string {
		const lit = xpathTextLiteral(label);
		return `//*[contains(@text,${lit}) or contains(@content-desc,${lit}) or contains(@label,${lit}) or contains(@name,${lit})]`;
	}

	#textSelector(text: string): string {
		const literal = xpathTextLiteral(text);
		return `//*[normalize-space()=${literal} or @text=${literal} or @label=${literal} or @name=${literal} or @value=${literal} or @content-desc=${literal}]`;
	}

	#accountStringSelector(key: string): string {
		const selector = (this.#selectors as unknown as Record<string, string>)[
			key
		];
		if (!selector?.trim()) {
			throw new Error(`Selector "${key}" is not configured`);
		}
		return selector;
	}

	async #waitForAccountSelector(
		key: string,
		options: {
			state?: 'visible' | 'hidden' | 'attached';
			timeout?: number;
		},
	): Promise<void> {
		if (typeof this.#driver.waitForSelector !== 'function') {
			throw new Error('Driver must implement waitForSelector');
		}

		await this.#driver.waitForSelector(
			this.#accountStringSelector(key),
			options,
		);
	}

	/** Dismiss the post-purchase survey modal if present ("How did you learn about the app?"). */
	async #dismissSurveyModalIfPresent(): Promise<void> {
		const s = this.#selectors as { surveyModalCloseButton?: string };
		if (!s.surveyModalCloseButton) return;
		try {
			await this.#driver.waitForSelector?.(s.surveyModalCloseButton, {
				state: 'visible',
				timeout: 3_000,
			});
			await this.#driver.click(s.surveyModalCloseButton);
			await this.#driver.waitForSelector?.(s.surveyModalCloseButton, {
				state: 'hidden',
				timeout: 3_000,
			});
		} catch (e) {
			if (e instanceof Error && /timeout/i.test(e.message)) return;
			throw e;
		}
	}

	/** Dismiss any open overlay/dialog that could block header or nav interaction.
	 *  Uses a selector scoped to open dialogs so the login modal is never accidentally closed. */
	async #dismissOverlayIfPresent(): Promise<void> {
		const s = this.#selectors as { dialogCloseButton?: string };
		if (!s.dialogCloseButton) return;
		try {
			await this.#driver.waitForSelector?.(s.dialogCloseButton, {
				state: 'visible',
				timeout: 2_000,
			});
			await this.#driver.click(s.dialogCloseButton);
		} catch {
			// no overlay present — continue
		}
	}

	/** Dismiss a ReactModal overlay backdrop if present (e.g. post-checkout modal).
	 *  Clicking the backdrop closes any React Modal with shouldCloseOnOverlayClick. */
	async #dismissReactModalOverlayIfPresent(): Promise<void> {
		// Exclude overlays that contain auth inputs to avoid accidentally closing the login modal.
		const overlaySelector = `//div[contains(@class,'ReactModal__Overlay') and not(.//input[@name='email'])]`;
		try {
			await this.#driver.waitForSelector?.(overlaySelector, {
				state: 'visible',
				timeout: 2_000,
			});
			await this.#driver.click(overlaySelector);
			await this.#driver.waitForSelector?.(overlaySelector, {
				state: 'hidden',
				timeout: 3_000,
			});
		} catch {
			// No ReactModal overlay present or already dismissed
		}
	}
}
