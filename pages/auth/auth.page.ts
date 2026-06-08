// cspell:words knicks nbanyk
import { waitForMagicLink } from '#drivers/messaging/email.provider';
import { waitForSms } from '#drivers/messaging/sms.provider';
import { extractSmsCodeFromBody } from '#drivers/messaging/sms.utils';
import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import {
	dismissWebBlockingOverlaysIfPresent,
	WEB_BLOCKING_OVERLAY_LOAD_DISMISS_MS,
} from '#pages/common/overlays';
import type {
	AUTH_SELECTORS_NATIVE,
	AUTH_SELECTORS_NATIVE_ANDROID,
	AUTH_SELECTORS_NATIVE_IOS,
	AUTH_SELECTORS_WEB,
} from '#selectors/auth.selectors';
import { INBOX } from '#support/config/inbox.config';
import { RUNTIME } from '#support/config/runtime.config';

type Selectors =
	| typeof AUTH_SELECTORS_NATIVE
	| typeof AUTH_SELECTORS_NATIVE_ANDROID
	| typeof AUTH_SELECTORS_NATIVE_IOS
	| typeof AUTH_SELECTORS_WEB;

/** How long to wait for the blocking overlay dismiss animation to complete. */
const OVERLAY_DISMISS_TIMEOUT_MS = 3_000;
const CODE_INCLUDES = 'Your the app Login verification code is:';
const MIN_PHONE_LENGTH_TO_MASK = 5;
const MASKED_PHONE_SUFFIX_LENGTH = 4;
const OTP_NAVIGATION_TIMEOUT_MS = 30_000;
const LOGIN_EMAIL_FORM_DISMISS_TIMEOUT_MS = 30_000;
const MAGIC_LINK_SUBJECT_DEFAULT = 'Login Link';
const LOGOUT_NAVIGATION_TIMEOUT_MS = 10_000;
const FAVORITES_LOGIN_PERFORMER_PATH =
	'/new-york-knicks-tickets/performers/nbanyk';
const FAVORITES_LOGIN_VENUE_PATH = '/venues/madison-square-garden';
const EXPIRED_SESSION_STATUS = 401;
const EXPIRED_SESSION_PATTERNS = [
	'**/v1/account**',
	'**/v1/me**',
	'**/v1/my-tickets**',
	'**/v1/tickets**',
	'**/api/**/account**',
	'**/api/**/me**',
	'**/api/**/my-tickets**',
	'**/api/**/tickets**',
] as const;

export class AuthPage {
	#driver: DriverAdapter;
	#selectors: Selectors;

	constructor(driver: DriverAdapter, selectors: Selectors) {
		this.#driver = driver;
		this.#selectors = selectors;
	}

	async loginButton(): Promise<void> {
		await this.#driver.click(this.#selectors.loginButton);
	}

	async logoutFromNativeProfile(timeoutMs: number): Promise<void> {
		const selector = this.#selectors.logoutButton;
		if (!selector?.trim()) {
			throw new Error(
				'logoutButton selector is not configured for native auth',
			);
		}
		await this.#driver.waitForSelector?.(selector, {
			state: 'visible',
			timeout: timeoutMs,
		});
		await this.#driver.click(selector);
		await this.#driver.waitForSelector?.(this.#selectors.loginButton, {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	async ensureLoggedOutFromNativeProfile(timeoutMs: number): Promise<void> {
		const logoutSelector = this.#selectors.logoutButton;
		const loginSelector = this.#selectors.loginButton;
		if (!loginSelector?.trim()) {
			throw new Error('loginButton selector is not configured for native auth');
		}

		if (logoutSelector?.trim()) {
			try {
				await this.#driver.waitForSelector?.(logoutSelector, {
					state: 'visible',
					timeout: timeoutMs,
				});
				await this.#driver.click(logoutSelector);
				await this.#driver.waitForSelector?.(loginSelector, {
					state: 'visible',
					timeout: timeoutMs,
				});
				return;
			} catch (error) {
				if (!(error instanceof Error && /timeout/i.test(error.message))) {
					throw error;
				}
			}
		}

		await this.#driver.waitForSelector?.(loginSelector, {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	/** Click the "Log In" button to open the auth modal (used on the home page). */
	async clickLogInButton(): Promise<void> {
		const isMobile = this.#driver.isMobileView?.();
		if (isMobile) {
			const s = this.#selectors as {
				mobileNavToggle?: string;
				mobileLoginButton?: string;
			};
			if (s.mobileNavToggle) {
				await this.#driver.waitForSelector?.(s.mobileNavToggle, {
					state: 'visible',
					timeout: 15_000,
				});
				await this.#driver.click(s.mobileNavToggle);
			}
			if (s.mobileLoginButton) {
				await this.#driver.click(s.mobileLoginButton);
				return;
			}
		}
		await this.loginButton();
	}

	async loginAsNewUser(email: string): Promise<void> {
		await this.loginAsNewUserAndReturnEmail(email);
	}

	async loginWithEmail(email: string): Promise<void> {
		await this.fillEmail(email);
		await this.clickSubmit();
		await this.#driver.waitForSelector?.(this.#selectors.emailTextBox, {
			state: 'hidden',
			timeout: LOGIN_EMAIL_FORM_DISMISS_TIMEOUT_MS,
		});
	}

	async loginFromHomePage(email: string): Promise<void> {
		await dismissWebBlockingOverlaysIfPresent(this.#driver, {
			timeoutMs: WEB_BLOCKING_OVERLAY_LOAD_DISMISS_MS,
		});
		await this.clickLogInButton();
		await this.waitForLoginModal();
		await this.loginAsNewUserAndReturnEmail(email);
		await this.waitForAccountMenu(LOGOUT_NAVIGATION_TIMEOUT_MS);
	}

	async loginAsNewUserAndReturnEmail(email: string): Promise<string> {
		const uniqueEmail = this.#makeEmailUnique(email);
		await this.#driver.fill(this.#selectors.emailTextBox, uniqueEmail);
		await this.#driver.click(this.#selectors.continueButton);
		// Wait for the auth modal to fully dismiss before returning — ensures the
		// auth token is set before any subsequent navigation step runs.
		await this.#driver.waitForSelector?.(this.#selectors.emailTextBox, {
			state: 'hidden',
			timeout: 30_000,
		});
		return uniqueEmail;
	}

	async loginWithExactEmail(email: string): Promise<void> {
		await this.#driver.fill(this.#selectors.emailTextBox, email);
		await this.#driver.click(this.#selectors.continueButton);
		await this.#driver.waitForSelector?.(this.#selectors.emailTextBox, {
			state: 'hidden',
			timeout: 30_000,
		});
	}

	async loginAsExistingUserOnCheckoutPage(
		email: string,
		phoneNumber: string,
	): Promise<void> {
		// The email opt-in overlay (exp-email-opt-in-sheet-events) can appear at any
		// point during the auth flow. Dismiss it before each interaction.
		await this.#dismissBlockingOverlayIfPresent();
		await this.#driver.fill(this.#selectors.emailTextBox, email);
		await this.#dismissBlockingOverlayIfPresent();
		const onlyAfter = Date.now();
		await this.#driver.click(this.#selectors.continueButton);
		const sms = await waitForSms(phoneNumber, {
			bodyIncludes: CODE_INCLUDES,
			onlyAfter,
		});
		const confirmationCode = extractSmsCodeFromBody(sms);

		if (!confirmationCode) {
			throw new Error(this.#formatMissingOtpError(sms));
		}

		const codeSelector = this.#selectors.confirmationCodeTextBox;
		if (!codeSelector || codeSelector.trim() === '') {
			throw new Error(
				'confirmationCodeTextBox selector not configured for active platform',
			);
		}
		await this.#driver.fill(codeSelector, confirmationCode);
		await this.#dismissBlockingOverlayIfPresent();
		await this.#driver.click(this.#selectors.continueButton);
		// Wait for the OTP form to disappear, confirming the page has navigated
		// away from the verification screen before the caller proceeds.
		await this.#driver.waitForSelector?.(codeSelector, {
			state: 'hidden',
			timeout: OTP_NAVIGATION_TIMEOUT_MS,
		});
	}

	async #dismissBlockingOverlayIfPresent(): Promise<void> {
		const sel = this.#selectors.blockingOverlayDismissButton;
		if (!sel?.trim()) return;
		// Use isVisible (non-waiting) so this check completes instantly when there
		// is no overlay, avoiding a ~12 s timeout on every auth call.
		const isVisible = (await this.#driver.isVisible?.(sel)) ?? false;
		if (!isVisible) return;
		try {
			await this.#driver.click(sel);
			// Wait for the overlay element to leave the DOM instead of sleeping.
			await this.#driver.waitForSelector?.(sel, {
				state: 'hidden',
				timeout: OVERLAY_DISMISS_TIMEOUT_MS,
			});
		} catch {
			// overlay may have auto-closed; safe to continue
		}
	}

	async loginWithExistingUser(
		email: string,
		phoneNumber: string,
		domain: string,
	): Promise<void> {
		await this.#driver.goto?.(`${domain}/`);
		await dismissWebBlockingOverlaysIfPresent(this.#driver, {
			timeoutMs: WEB_BLOCKING_OVERLAY_LOAD_DISMISS_MS,
		});
		const logInButtonSel = this.#webSelector('logInButton');
		await this.#driver.waitForSelector?.(logInButtonSel, { timeout: 15_000 });
		await this.#driver.click(logInButtonSel);
		await this.#driver.waitForSelector?.(this.#selectors.emailTextBox, {
			timeout: 15_000,
		});
		await this.fillEmail(email);
		await this.#dismissAllInPricingModalIfPresent();
		const onlyAfter = Date.now();
		await this.#driver.click(this.#selectors.continueButton);
		const sms = await waitForSms(phoneNumber, {
			bodyIncludes: CODE_INCLUDES,
			onlyAfter,
		});
		const confirmationCode = extractSmsCodeFromBody(sms);
		if (!confirmationCode) {
			throw new Error(this.#formatMissingOtpError(sms));
		}
		await this.fillConfirmationCode(confirmationCode);
		await this.waitForAccountMenu(LOGOUT_NAVIGATION_TIMEOUT_MS);
	}

	async openLoginModal(timeout: number): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.loginButton, {
			timeout,
		});
		await this.#driver.click(this.#selectors.loginButton);
	}

	async waitForLoginModal(timeout = 10_000): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.loginModal, {
			state: 'visible',
			timeout,
		});
	}

	async waitForBottomSheet(title: string, timeout: number): Promise<void> {
		await this.#driver.waitForSelector?.(this.#textSelector(title), {
			state: 'visible',
			timeout,
		});
	}

	async waitForLoginEntryState(timeout = 10_000): Promise<void> {
		await this.waitForLoginModal(timeout);
		await this.#driver.waitForSelector?.(this.#selectors.emailTextBox, {
			state: 'visible',
			timeout,
		});
	}

	async fillEmail(email: string): Promise<void> {
		if (this.#driver.enterCharsSequentially) {
			await this.#driver.enterCharsSequentially(
				this.#selectors.emailTextBox,
				email,
			);
		} else {
			await this.#driver.fill(this.#selectors.emailTextBox, email);
		}
	}

	async fillNewUserEmail(baseEmail = 'qa@example.com'): Promise<string> {
		const email = this.#makeEmailUnique(baseEmail);
		await this.fillEmail(email);
		return email;
	}

	async clickSubmit(): Promise<void> {
		await this.#driver.click(this.#selectors.continueButton);
	}

	async submitEmail(): Promise<void> {
		await this.clickSubmit();
	}

	async waitForToast(text: string, timeout: number): Promise<void> {
		await this.#driver.waitForSelector?.(this.#textSelector(text), {
			state: 'visible',
			timeout,
		});
	}

	async submitConfirmationCodeForm(): Promise<void> {
		const otpSel = this.#selectors.confirmationCodeTextBox;
		if (otpSel && otpSel.trim() !== '' && this.#driver.pressKey) {
			await this.#driver.pressKey(otpSel, 'Enter');
		} else {
			await this.#driver.click(this.#selectors.continueButton);
		}
	}

	async isOtpScreenVisible(): Promise<boolean> {
		return (
			(await this.#driver.isVisible?.(
				this.#selectors.confirmationCodeTextBox,
			)) ?? false
		);
	}

	async touchOtpField(): Promise<void> {
		const sel = this.#selectors.confirmationCodeTextBox;
		if (!sel || sel.trim() === '') return;
		await this.#driver.fill(sel, '');
	}

	async fillConfirmationCode(code: string): Promise<void> {
		const sel = this.#selectors.confirmationCodeTextBox;
		if (!sel || sel.trim() === '') {
			throw new Error(
				'confirmationCodeTextBox selector not configured for active platform',
			);
		}
		await this.#driver.fill(sel, code);
	}

	async verifySubmitButtonEnabled(timeout: number): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.enabledSubmitButton, {
			timeout,
		});
	}

	async waitForLoginComplete(
		timeout: number = OTP_NAVIGATION_TIMEOUT_MS,
	): Promise<void> {
		const sel = this.#selectors.confirmationCodeTextBox;
		if (!sel || sel.trim() === '') return;

		await this.#driver.waitForSelector?.(sel, { state: 'hidden', timeout });
	}

	async waitForEmailFormHidden(
		timeout: number = OTP_NAVIGATION_TIMEOUT_MS,
	): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.emailTextBox, {
			state: 'hidden',
			timeout,
		});
	}

	async waitForConfirmationCodeRejected(
		timeout: number = OTP_NAVIGATION_TIMEOUT_MS,
	): Promise<void> {
		const sel = this.#selectors.invalidConfirmationCodeInput;
		if (!sel || sel.trim() === '') {
			throw new Error(
				'invalidConfirmationCodeInput selector not configured for active platform',
			);
		}

		await this.#driver.waitForSelector?.(sel, { timeout });
	}

	async verifyLoggedIn(timeout: number): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.myTicketsDropdown, {
			timeout,
		});
	}

	async isLoggedIn(): Promise<boolean> {
		return (
			(await this.#driver.isVisible?.(
				this.#webSelector('accountMenuButton'),
			)) ?? false
		);
	}

	async verifyNotLoggedIn(timeout = 3_000): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.myTicketsDropdown, {
			state: 'hidden',
			timeout,
		});
	}

	async verifyLoginModalOpen(): Promise<void> {
		const visible =
			(await this.#driver.isVisible?.(this.#selectors.loginModal)) ?? false;
		if (!visible) {
			throw new Error(
				'Expected "Log In" modal to be open but it is not visible',
			);
		}
	}

	async closeLoginModal(timeout: number): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#selectors.loginModalCloseButton,
			{ timeout },
		);
		await this.#driver.click(this.#selectors.loginModalCloseButton);
		await this.#driver.waitForSelector?.(this.#selectors.loginModal, {
			state: 'hidden',
			timeout,
		});
	}

	async verifyLoginModalClosed(timeout: number): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.loginModal, {
			state: 'hidden',
			timeout,
		});
	}

	async verifyLoginButtonVisible(timeout: number): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.loginButton, {
			timeout,
		});
	}

	async verifyEmailValidationError(
		errorText: string,
		timeout: number,
	): Promise<void> {
		const nativeMsg = await this.#driver.getValidationMessage?.(
			this.#selectors.emailTextBox,
		);
		if (nativeMsg?.includes(errorText)) return;

		await this.#driver.waitForSelector?.(
			this.#selectors.emailValidationError(errorText),
			{ timeout },
		);
	}

	async verifyOtpError(errorText: string, timeout: number): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#selectors.otpValidationError(errorText),
			{ timeout },
		);
	}

	async fetchMagicLink(
		emailAddress: string,
		timeout: number,
		onlyAfter?: number,
	): Promise<string> {
		return await waitForMagicLink(
			{
				linkRegex:
					/<a\s[^>]*href="(https:\/\/link\.clicks\.myapp\.co[^"]+)"[\s\S]{0,300}?id="singinButton"/i,
				onlyAfter,
				subjectIncludes: INBOX.magicLinkSubject ?? MAGIC_LINK_SUBJECT_DEFAULT,
				to: emailAddress,
			},
			timeout,
		);
	}

	async navigateToUrl(url: string): Promise<void> {
		if (!this.#driver.goto) {
			throw new Error('Driver does not support goto() navigation');
		}
		await this.#driver.goto(url);
	}

	async visitFavoritesLoginPerformerPage(): Promise<void> {
		const domain = RUNTIME.domain;
		if (!domain) throw new Error('DOMAIN environment variable is required');
		await this.navigateToUrl(`${domain}${FAVORITES_LOGIN_PERFORMER_PATH}`);
	}

	async visitFavoritesLoginVenuePage(): Promise<void> {
		const domain = RUNTIME.domain;
		if (!domain) throw new Error('DOMAIN environment variable is required');
		await this.navigateToUrl(`${domain}${FAVORITES_LOGIN_VENUE_PATH}`);
	}

	async visitLoginPage(): Promise<void> {
		const domain = RUNTIME.domain;
		if (!domain) throw new Error('DOMAIN environment variable is required');
		await this.navigateToUrl(`${domain}/login`);
	}

	async navigateToMyAccountPage(timeout: number): Promise<void> {
		await this.#driver.click(this.#selectors.myTicketsDropdown);
		await this.#driver.waitForSelector?.(this.#selectors.myAccountNavLink, {
			state: 'visible',
			timeout,
		});
		await this.#driver.click(this.#selectors.myAccountNavLink);
	}

	async requestAccountDeletion(timeout: number): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#selectors.requestAccountDeletionButton,
			{ timeout },
		);
		await this.#driver.click(this.#selectors.requestAccountDeletionButton);
	}

	async confirmAccountDeletion(timeout: number): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.accountDeletionModal, {
			state: 'visible',
			timeout,
		});
		await this.#driver.click(this.#selectors.confirmDeletionButton);
	}

	async navigateToRoute(path: string, domain: string): Promise<void> {
		if (this.#driver.pushState) {
			await this.#driver.pushState(path);
			return;
		}
		if (!this.#driver.goto) {
			throw new Error(
				'Driver must implement pushState() or goto() for navigateToRoute()',
			);
		}
		await this.#driver.goto(domain + path);
	}

	async useExpiredSessionFixture(): Promise<void> {
		if (!this.#driver.mockJsonResponse) {
			throw new Error(
				'Expired-session fixtures require a driver with mockJsonResponse support.',
			);
		}
		const body = {
			error: {
				code: 'SESSION_EXPIRED',
				message: 'Your session expired. Log in again to continue.',
				qaAutomation: {
					failureType: 'auth_session_expired',
					linearIssue: 'QA-314',
					safeForLinearIssue: true,
				},
			},
		};
		for (const pattern of EXPIRED_SESSION_PATTERNS) {
			await this.#driver.mockJsonResponse(pattern, {
				body,
				status: EXPIRED_SESSION_STATUS,
			});
		}
	}

	async clearExpiredSessionFixture(): Promise<void> {
		if (!this.#driver.clearMockResponses) return;
		for (const pattern of EXPIRED_SESSION_PATTERNS) {
			await this.#driver.clearMockResponses(pattern);
		}
	}

	async clearBrowserAuthState(): Promise<void> {
		await this.#driver.clearCookies?.();
		await this.#driver.evaluateScript?.(`
			localStorage.clear();
			sessionStorage.clear();
			document.cookie.split(';').forEach((cookie) => {
				const name = cookie.split('=')[0]?.trim();
				if (name) {
					document.cookie = name + '=; Max-Age=0; path=/';
				}
			});
		`);
	}

	async waitForAccountMenu(timeoutMs: number): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#webSelector('accountMenuButton'),
			{
				state: 'visible',
				timeout: timeoutMs,
			},
		);
	}

	async waitForUrl(pattern: string | RegExp, timeoutMs: number): Promise<void> {
		if (!this.#driver.waitForURL) {
			throw new Error('Driver does not support waitForURL() navigation waits');
		}
		await this.#driver.waitForURL(pattern, timeoutMs);
	}

	async waitForAccountMenuHidden(timeoutMs: number): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#webSelector('accountMenuButton'),
			{
				state: 'hidden',
				timeout: timeoutMs,
			},
		);
	}

	async openAccountMenu(): Promise<void> {
		await this.#driver.click(this.#webSelector('accountMenuButton'));
	}

	async clickLogOut(
		location: 'account_menu' | 'order_confirm_page',
	): Promise<void> {
		if (location === 'order_confirm_page') {
			await this.#driver.click(this.#webSelector('orderConfirmLogOutButton'));
		} else {
			await this.#driver.click(this.#webSelector('logOutOption'));
		}
	}

	async logout(): Promise<void> {
		await this.openAccountMenu();
		await this.#driver.click(this.#webSelector('logOutOption'));
		await this.#driver.waitForURL?.(
			/^https?:\/\/[^/]+\/(?:\?.*)?$/,
			LOGOUT_NAVIGATION_TIMEOUT_MS,
		);
		await this.waitForLogInButton(LOGOUT_NAVIGATION_TIMEOUT_MS);
	}

	async waitForLogInButton(timeoutMs: number): Promise<void> {
		await dismissWebBlockingOverlaysIfPresent(this.#driver, {
			timeoutMs: WEB_BLOCKING_OVERLAY_LOAD_DISMISS_MS,
		});
		await this.#driver.waitForSelector?.(this.#webSelector('logInButton'), {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	async waitForHomePage(timeoutMs: number): Promise<void> {
		await this.#driver.waitForURL?.(/^https?:\/\/[^/]+\/(?:\?.*)?$/, timeoutMs);
	}

	async pressPopularEventsFavoriteButton(): Promise<void> {
		await this.#driver.clickFirstElement?.(
			this.#webFavoritesSelector('popularEventsFavoriteButton'),
		);
	}

	async pressTopArtistsFavoriteButton(): Promise<void> {
		await this.#driver.clickFirstElement?.(
			this.#webFavoritesSelector('topArtistsFavoriteButton'),
		);
	}

	async pressHeaderFavoriteButton(): Promise<void> {
		await this.#driver.clickFirstElement?.(
			this.#webFavoritesSelector('favoriteButton'),
		);
	}

	async pressFavoriteLoginButton(buttonText: string): Promise<void> {
		await this.#driver.click(
			this.#webFavoriteSelectorFunction('favoriteLoginButton', buttonText),
		);
	}

	async fillNewUserEmailForFavoritesLogin(email: string): Promise<void> {
		await this.fillEmail(this.#makeEmailUnique(email));
	}

	async openMyFavoritesFromAccountMenu(): Promise<void> {
		await this.openAccountMenu();
		await this.#driver.click(this.#webFavoritesSelector('myFavoritesMenuItem'));
	}

	async waitForFavoriteLoginHeading(
		headingText: string,
		timeoutMs: number,
	): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#webFavoriteSelectorFunction('favoriteLoginHeading', headingText),
			{ timeout: timeoutMs },
		);
	}

	async waitForFavoriteLoginMessage(
		messageText: string,
		timeoutMs: number,
	): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#webFavoriteSelectorFunction('favoriteLoginMessage', messageText),
			{ timeout: timeoutMs },
		);
	}

	async waitForFavoriteLoginButton(
		buttonText: string,
		timeoutMs: number,
	): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#webFavoriteSelectorFunction('favoriteLoginButton', buttonText),
			{ timeout: timeoutMs },
		);
	}

	async waitForFavoriteToast(
		toastText: string,
		timeoutMs: number,
	): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#webFavoriteSelectorFunction('favoriteToast', toastText),
			{ timeout: timeoutMs },
		);
	}

	async waitForHeaderFavoriteFilled(timeoutMs: number): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#webFavoritesSelector('favoriteButtonFilled'),
			{ timeout: timeoutMs },
		);
	}

	async waitForHeaderFavoriteUnfilled(timeoutMs: number): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#webFavoritesSelector('favoriteButtonFilled'),
			{ state: 'hidden', timeout: timeoutMs },
		);
	}

	async waitForHeaderFavoriteHidden(timeoutMs: number): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#webFavoritesSelector('favoriteButton'),
			{ state: 'hidden', timeout: timeoutMs },
		);
	}

	expectCurrentUrlHasParameter(parameterName: string): void {
		const url = this.#driver.url?.() ?? '';
		if (!new URL(url).searchParams.has(parameterName)) {
			throw new Error(`Expected URL to include "${parameterName}" parameter`);
		}
	}

	async waitForMyFavoritesPage(timeoutMs: number): Promise<void> {
		await this.#driver.waitForURL?.(/my-favorites/i, timeoutMs);
	}

	async waitForMyFavoritesContent(timeoutMs: number): Promise<void> {
		await this.#driver.waitForSelector?.(
			this.#webFavoritesSelector('myFavoritesPageContent'),
			{ timeout: timeoutMs },
		);
	}

	async waitForLogInPage(timeoutMs: number): Promise<void> {
		await this.#driver.waitForSelector?.(this.#selectors.emailTextBox, {
			state: 'visible',
			timeout: timeoutMs,
		});
	}

	async refreshPage(): Promise<void> {
		await this.#driver.reloadPage?.();
	}

	async setNetworkOffline(offline: boolean): Promise<void> {
		await this.#driver.setOffline?.(offline);
	}

	async #dismissAllInPricingModalIfPresent(): Promise<void> {
		const letsGoButton = `//button[normalize-space(.)="Let's Go!"]`;
		const isVisible = await this.#driver.isVisibleSelector?.(letsGoButton);
		if (isVisible) {
			await this.#driver.click(letsGoButton);
		}
	}

	#webSelector(
		key: keyof Omit<
			typeof import('#selectors/auth.selectors').AUTH_SELECTORS_WEB,
			keyof typeof import('#selectors/auth.selectors').AUTH_SELECTORS_NATIVE
		>,
	): string {
		const sel = (this.#selectors as unknown as Record<string, string>)[key];
		if (!sel || sel.trim() === '') {
			throw new Error(
				`Selector "${key}" is not configured for the active platform.`,
			);
		}
		return sel;
	}

	#webFavoritesSelector(
		key:
			| 'favoriteButton'
			| 'favoriteButtonFilled'
			| 'myFavoritesMenuItem'
			| 'myFavoritesPageContent'
			| 'popularEventsFavoriteButton'
			| 'topArtistsFavoriteButton',
	): string {
		const sel = (this.#selectors as unknown as Record<string, string>)[key];
		if (!sel || sel.trim() === '') {
			throw new Error(
				`Selector "${key}" is not configured for the active platform.`,
			);
		}
		return sel;
	}

	#webFavoriteSelectorFunction(
		key:
			| 'favoriteLoginButton'
			| 'favoriteLoginHeading'
			| 'favoriteLoginMessage'
			| 'favoriteToast',
		text: string,
	): string {
		const selector = (
			this.#selectors as unknown as Record<string, (value: string) => string>
		)[key];
		if (typeof selector !== 'function') {
			throw new Error(
				`Selector "${key}" is not configured for the active platform.`,
			);
		}
		return selector(text);
	}

	#textSelector(text: string): string {
		const literal = this.#xpathLiteral(text);
		return `//*[contains(@text,${literal}) or contains(@label,${literal}) or contains(@name,${literal}) or contains(@value,${literal}) or contains(@content-desc,${literal})]`;
	}

	#xpathLiteral(value: string): string {
		if (!value.includes('"')) return `"${value}"`;
		if (!value.includes("'")) return `'${value}'`;
		const parts = value.split('"').map((part) => `"${part}"`);
		return `concat(${parts.join(`, '"', `)})`;
	}

	#formatMissingOtpError(sms: { id?: string; from?: string | null }): string {
		const fromMasked =
			sms.from != null && sms.from.length >= MIN_PHONE_LENGTH_TO_MASK
				? `***${sms.from.slice(-MASKED_PHONE_SUFFIX_LENGTH)}`
				: '[REDACTED]';
		return `Could not extract verification code. SMS id=${sms.id ?? 'unknown'} from=${fromMasked} [REDACTED SMS BODY]`;
	}

	#makeEmailUnique(email: string): string {
		const separator = '@';
		const parts = email.split(separator);

		if (parts.length !== 2) {
			throw new Error(
				`Invalid email format: email must contain exactly one '@' character. Received: ${email}`,
			);
		}

		const localPart = parts[0]?.trim();
		if (!localPart) {
			throw new Error(
				`Invalid email format: email must have a non-empty local part before '@'. Received: ${email}`,
			);
		}

		const delimiter = email.includes('+') ? '-' : '+';
		parts[0] += delimiter + Date.now().toString();

		return parts.join(separator);
	}
}

export class NativeAuthPage extends AuthPage {}

export class WebAuthPage extends AuthPage {}
