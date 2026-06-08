import './allure';
import { mkdir, writeFile } from 'node:fs/promises';
import { join as joinPath, resolve as resolvePath } from 'node:path';
import {
	After,
	Before,
	BeforeAll,
	type ITestCaseHookParameter,
	Status,
	setDefaultTimeout,
} from '@cucumber/cucumber';
import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import {
	createNativeAccountPage,
	createWebAccountPage,
} from '#pages/account/account.factories';
import { createNativeAskPage } from '#pages/ask/ask.factories';
import {
	createNativeAuthPage,
	createWebAuthPage,
} from '#pages/auth/auth.factories';
import {
	createNativeCheckoutPage,
	createWebCheckoutPage,
} from '#pages/checkout/checkout.factories';
import { createNativeDeepLinksPage } from '#pages/deep-links/deep-links.factories';
import { createNativeEventPage } from '#pages/event/event.factories';
import {
	createNativeHomePage,
	createWebHomePage,
} from '#pages/home/home.factories';
import { createWebJuniperSquarePage } from '#pages/juniper-square/juniper-square.factories';
import {
	createNativeListingPage,
	createWebListingPage,
} from '#pages/listing/listing.factories';
import {
	createNativeListingDetailPage,
	createWebListingDetailPage,
} from '#pages/listing-details/listing-detail.factories';
import {
	createWebMarketingPage,
	createWebPromoCodePage,
} from '#pages/marketing/marketing.factories';
import { createWebNotificationsPage } from '#pages/notifications/notifications.factories';
import { createWebPurchasePage } from '#pages/purchase/purchase.factories';
import {
	createNativeSearchPage,
	createWebSearchPage,
} from '#pages/search/search.factories';
import { createNativeSellPage } from '#pages/sell/sell.factories';
import { createWebSitemapPage } from '#pages/sitemap/sitemap.factories';
import { DIALOG_SELECTORS_ANDROID } from '#selectors/native/dialog.selectors';
import {
	shouldResetAppState,
	withReusableStateScenarioTags,
} from '#support/config/reusable-state.config';
import type { Platform } from '#support/config/runtime.config';
import { RUNTIME } from '#support/config/runtime.config';
import { VERSIONS } from '#support/config/versions.config';
import type { World } from '#support/world';
import {
	captureRetryEvidence,
	classifyScenarioFailure,
	mergeEvidence,
	persistAutomationAuditTrail,
} from './automation-audit';
import {
	annotateReport,
	getScreenshot,
	startVideoRecording,
	stopVideoRecording,
} from './hooks.utils';

// Set global timeout
export const SECOND_IN_MILLISECONDS = 1_000;
export const MINUTE_IN_MILLISECONDS = 60 * SECOND_IN_MILLISECONDS;
export const HOUR_IN_MILLISECONDS = 60 * MINUTE_IN_MILLISECONDS;
export const DAY_IN_MILLISECONDS = 24 * HOUR_IN_MILLISECONDS;
export const DAYS_IN_YEAR = 365;
export const YEAR_IN_MILLISECONDS = DAYS_IN_YEAR * DAY_IN_MILLISECONDS;
const DEFAULT_STEP_TIMEOUT_SECONDS = 30;
setDefaultTimeout(DEFAULT_STEP_TIMEOUT_SECONDS * SECOND_IN_MILLISECONDS);

const NATIVE_LAUNCH_STABILITY_MS = 2_000;
const NATIVE_LAUNCH_WAIT_TIMEOUT_MS = 30_000;
const NATIVE_LAUNCH_MAX_ATTEMPTS = 3;
const NATIVE_LAUNCH_RETRY_DELAY_MS = 3_000;

async function writeReporterEnvironment(): Promise<void> {
	const outDir = resolvePath('reports', 'results');
	await mkdir(outDir, { recursive: true });

	const lines = [
		['browser', RUNTIME.browser],
		['commitSha', VERSIONS.commitSha || ''],
		['device', RUNTIME.device],
		['gitTag', VERSIONS.gitTag],
		['nativeVersion', VERSIONS.nativeVersion],
		['platform', RUNTIME.platform],
		['webDevice', RUNTIME.webDeviceProfile],
		['webFormFactor', RUNTIME.webFormFactor],
		['webVersion', VERSIONS.webVersion],
	]
		.map(([key, value]) => (value ? `${key}=${value}` : null))
		.filter(Boolean);

	const filePath = joinPath(outDir, 'environment.properties');
	await writeFile(filePath, lines.join('\n'), 'utf8');
}

BeforeAll(async () => {
	await writeReporterEnvironment();
});

function captureNativeRetryEvidence(
	world: World,
	attempt: number,
	stage: 'before' | 'after',
) {
	return captureRetryEvidence(
		world.adapter,
		world.currentScenarioName ?? 'native-launch',
		attempt,
		stage,
	);
}

async function waitForNativeForeground(
	world: World,
	attempt: number,
): Promise<boolean> {
	let evidence = await captureNativeRetryEvidence(world, attempt, 'before');

	await world.adapter.relaunchApp?.();
	// TODO: Remove this workaround once emulator build bug is fixed
	await world.adapter.dismissAppStoppedDialog?.(
		DIALOG_SELECTORS_ANDROID.closeAppButton,
	);

	const inForeground = await world.adapter.waitForAppLaunch?.({
		timeoutMs: NATIVE_LAUNCH_WAIT_TIMEOUT_MS,
	});

	evidence = mergeEvidence(
		evidence,
		await captureNativeRetryEvidence(world, attempt, 'after'),
	);

	if (inForeground !== false) {
		world.recordAudit({
			attempt,
			decision: 'native_launch_retry_succeeded',
			evidence,
			kind: 'retry',
		});
		return true;
	}

	await world.adapter.dismissAppStoppedDialog?.(
		DIALOG_SELECTORS_ANDROID.closeAppButton,
	);
	world.recordAudit({
		attempt,
		decision:
			attempt < NATIVE_LAUNCH_MAX_ATTEMPTS
				? 'native_launch_retrying_after_foreground_timeout'
				: 'native_launch_exhausted_retries',
		evidence: mergeEvidence(evidence, {
			errorMessage: `App did not reach foreground within ${NATIVE_LAUNCH_WAIT_TIMEOUT_MS}ms.`,
		}),
		kind: 'guardrail',
	});

	return false;
}

async function finalizeNativeLaunch(adapter: DriverAdapter): Promise<void> {
	await adapter.launchApp?.();
	await new Promise((resolve) =>
		setTimeout(resolve, NATIVE_LAUNCH_STABILITY_MS),
	);
}

async function performNativeRelaunch(this: World): Promise<void> {
	if (this.platform !== 'native' || !this.adapter) return;

	for (let attempt = 1; attempt <= NATIVE_LAUNCH_MAX_ATTEMPTS; attempt++) {
		const launched = await waitForNativeForeground(this, attempt);
		if (launched) {
			await finalizeNativeLaunch(this.adapter);
			return;
		}
		if (attempt < NATIVE_LAUNCH_MAX_ATTEMPTS) {
			await new Promise((resolve) =>
				setTimeout(resolve, NATIVE_LAUNCH_RETRY_DELAY_MS),
			);
		}
	}

	throw new Error(
		`Native app did not reach foreground after ${NATIVE_LAUNCH_MAX_ATTEMPTS} launch attempts.`,
	);
}

/**
 * Web QA email / All-in Pricing overlays: dismissed after navigation in `HomePage.visit`
 * and when entering checkout (`CheckoutPage.waitForPageLoad`). A global BeforeStep hook was
 * removed to avoid per-step overhead on every web scenario (see PR review).
 */

function registerWebPages(world: World): void {
	world.setPage('web', 'account', createWebAccountPage(world.adapter));
	world.setPage('web', 'auth', createWebAuthPage(world.adapter));
	world.setPage('web', 'home', createWebHomePage(world.adapter));
	world.setPage(
		'web',
		'juniperSquare',
		createWebJuniperSquarePage(world.adapter),
	);
	world.setPage('web', 'listing', createWebListingPage(world.adapter));
	world.setPage(
		'web',
		'listingDetail',
		createWebListingDetailPage(world.adapter),
	);
	world.setPage('web', 'marketing', createWebMarketingPage(world.adapter));
	world.setPage(
		'web',
		'notifications',
		createWebNotificationsPage(world.adapter),
	);
	world.setPage('web', 'promoCode', createWebPromoCodePage(world.adapter));
	world.setPage('web', 'purchase', createWebPurchasePage(world.adapter));
	world.setPage('web', 'sitemap', createWebSitemapPage(world.adapter));
	world.setPage('web', 'search', createWebSearchPage(world.adapter));
	world.setPage('web', 'checkout', createWebCheckoutPage(world.adapter));
}

function registerNativePages(world: World): void {
	world.setPage('native', 'account', createNativeAccountPage(world.adapter));
	world.setPage('native', 'ask', createNativeAskPage(world.adapter));
	world.setPage('native', 'auth', createNativeAuthPage(world.adapter));
	world.setPage('native', 'event', createNativeEventPage(world.adapter));
	world.setPage('native', 'home', createNativeHomePage(world.adapter));
	world.setPage('native', 'listing', createNativeListingPage(world.adapter));
	world.setPage(
		'native',
		'listingDetail',
		createNativeListingDetailPage(world.adapter),
	);
	world.setPage('native', 'checkout', createNativeCheckoutPage(world.adapter));
	world.setPage(
		'native',
		'deepLinks',
		createNativeDeepLinksPage(world.adapter),
	);
	world.setPage('native', 'search', createNativeSearchPage(world.adapter));
	world.setPage('native', 'sell', createNativeSellPage(world.adapter));
}

function registerPagesForPlatform(this: World): void {
	switch (this.platform) {
		case 'web': {
			registerWebPages(this);
			break;
		}
		case 'native': {
			registerNativePages(this);
			break;
		}
		default: {
			const invalid: never = this.platform;
			throw new Error(
				`Unsupported platform for page registration: ${String(invalid)}`,
			);
		}
	}
}

Before(
	RUNTIME.platform === 'native' ? { timeout: 600_000 } : {},
	async function (this: World, scenario: ITestCaseHookParameter) {
		this.currentFeatureUri = scenario.pickle.uri;
		this.currentScenarioName = scenario.pickle.name;
		this.currentScenarioTags = scenario.pickle.tags.map((tag) => tag.name);
		await withReusableStateScenarioTags(this.currentScenarioTags, () =>
			this.init(),
		);
		await performNativeRelaunch.call(this);
		registerPagesForPlatform.call(this);
		await annotateReport(this.platform);
		this.videoPath = await startVideoRecording(
			this.platform,
			this.adapter,
			scenario,
		);
	},
);

function attachBuffer(this: World, buffer: Buffer | null, type: string): void {
	if (typeof this.attach !== 'function') return;
	if (buffer === null) return;

	this.attach(buffer, type);
}

async function tryAttachFailureScreenshot(
	world: World,
	adapter: DriverAdapter,
	scenario: ITestCaseHookParameter,
): Promise<void> {
	try {
		attachBuffer.call(
			world,
			await getScreenshot(adapter, scenario),
			'image/png',
		);
	} catch (error) {
		console.warn('Failed to attach failure screenshot', error);
	}
}

async function tryAttachStoppedVideo(
	world: World,
	adapter: DriverAdapter,
	videoPath: string | undefined,
): Promise<void> {
	try {
		const videoResult = await stopVideoRecording(adapter, videoPath);

		attachBuffer.call(
			world,
			videoResult?.buffer ?? null,
			videoResult?.mimeType ?? 'video/mp4',
		);
	} catch (error) {
		console.warn('Failed to stop or attach video recording', error);
	}
}

async function tryResetWebAppState(
	adapter: DriverAdapter,
	platform: Platform,
	tags: readonly string[],
): Promise<void> {
	if (!shouldResetAppState(platform, tags)) return;

	try {
		await adapter.resetAppState?.();
	} catch (error) {
		console.warn('Could not reset app state', error);
	}
}

function recordFailureClassification(
	world: World,
	scenario: ITestCaseHookParameter,
): void {
	if (scenario.result?.status !== Status.FAILED) return;

	const classification = classifyScenarioFailure(scenario.result.message);
	world.recordAudit({
		decision: classification,
		evidence: scenario.result.message
			? { errorMessage: scenario.result.message }
			: undefined,
		kind: 'failure_classification',
	});
}

async function tryPersistAutomationAudit(
	world: World,
	scenario: ITestCaseHookParameter,
): Promise<void> {
	if (!world.hasAuditRecords()) return;

	const auditTrail = world.buildAuditTrail();
	auditTrail.classification =
		scenario.result?.status === Status.FAILED
			? classifyScenarioFailure(scenario.result.message)
			: undefined;

	try {
		await world.attach?.(
			`${JSON.stringify(auditTrail, null, 2)}\n`,
			'application/json',
		);
		await persistAutomationAuditTrail(scenario, auditTrail);
	} catch (error) {
		console.warn('Failed to persist scenario automation audit trail', error);
	}
}

After(async function (this: World, scenario: ITestCaseHookParameter) {
	const adapter = this.adapter;

	if (!adapter) {
		recordFailureClassification(this, scenario);
		await tryPersistAutomationAudit(this, scenario);
		console.warn(
			'Skipping native cleanup because the driver was not initialized.',
		);

		try {
			await this.close();
		} catch (error) {
			console.warn('World close failed after init error', error);
		}

		this.videoPath = undefined;

		return;
	}

	try {
		recordFailureClassification(this, scenario);
		await tryAttachFailureScreenshot(this, adapter, scenario);
		await tryAttachStoppedVideo(this, adapter, this.videoPath);
		await tryPersistAutomationAudit(this, scenario);
		// Skip resetAppState for native: it terminates the app and can trigger "keeps stopping".
		// Next scenario's Before will call relaunchApp() (terminate + launch) anyway.
		await tryResetWebAppState(adapter, this.platform, this.currentScenarioTags);
	} finally {
		try {
			await this.close();
		} catch (error) {
			console.warn('World close failed', error);
		}
		this.videoPath = undefined;
	}
});
