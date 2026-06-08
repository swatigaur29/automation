import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join as joinPath, resolve as resolvePath } from 'node:path';
import type { ITestCaseHookParameter } from '@cucumber/cucumber';
import type { DriverAdapter } from '#drivers/ui/ui.adapter';

export type AutomationFailureClassification =
	| 'product_failure'
	| 'automation_flake'
	| 'environment_issue'
	| 'selector_drift';

export type AuditDecisionKind =
	| 'retry'
	| 'guardrail'
	| 'self_healing'
	| 'failure_classification';

export type AuditEvidence = {
	afterScreenshotPath?: string;
	afterState?: string;
	beforeScreenshotPath?: string;
	beforeState?: string;
	errorMessage?: string;
};

export type AutomationAuditRecord = {
	attempt?: number;
	decision: string;
	evidence?: AuditEvidence;
	kind: AuditDecisionKind;
	timestamp: string;
};

export type AutomationAuditTrail = {
	classification?: AutomationFailureClassification;
	records: AutomationAuditRecord[];
	scenario: {
		name: string;
		platform: string;
		uri?: string;
	};
};

const AUDIT_RESULTS_DIR = resolvePath('reports', 'results', 'automation-audit');
const MAX_SLUG_LENGTH = 120;

function slugify(value: string): string {
	return value
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, MAX_SLUG_LENGTH);
}

function buildAttemptArtifactBase(
	scenarioName: string,
	attempt: number,
): string {
	const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
	return `${timestamp}-${slugify(scenarioName || 'scenario')}-attempt-${attempt}`;
}

async function safeReadState(
	adapter: DriverAdapter,
): Promise<string | undefined> {
	try {
		const parts = [
			typeof adapter.getAppIdentifier === 'function'
				? await adapter.getAppIdentifier()
				: undefined,
			typeof adapter.title === 'function' ? await adapter.title() : undefined,
			typeof adapter.url === 'function' ? adapter.url() : undefined,
		].filter(Boolean);

		return parts.length > 0 ? parts.join(' | ') : undefined;
	} catch {
		return undefined;
	}
}

async function safeWriteBuffer(
	path: string,
	buffer: Buffer,
): Promise<string | undefined> {
	try {
		await mkdir(dirname(path), { recursive: true });
		await writeFile(path, buffer);
		return path;
	} catch {
		return undefined;
	}
}

async function safeCaptureScreenshot(
	adapter: DriverAdapter,
	path: string,
): Promise<string | undefined> {
	if (typeof adapter.screenshot !== 'function') return undefined;

	try {
		const buffer = await adapter.screenshot();
		return await safeWriteBuffer(path, buffer);
	} catch {
		return undefined;
	}
}

export async function captureRetryEvidence(
	adapter: DriverAdapter,
	scenarioName: string,
	attempt: number,
	stage: 'before' | 'after',
): Promise<AuditEvidence> {
	const artifactBase = buildAttemptArtifactBase(scenarioName, attempt);
	const screenshotPath = joinPath(
		AUDIT_RESULTS_DIR,
		`${artifactBase}-${stage}.png`,
	);
	const state = await safeReadState(adapter);
	const persistedScreenshotPath = await safeCaptureScreenshot(
		adapter,
		screenshotPath,
	);

	return stage === 'before'
		? {
				beforeScreenshotPath: persistedScreenshotPath,
				beforeState: state,
			}
		: {
				afterScreenshotPath: persistedScreenshotPath,
				afterState: state,
			};
}

export function mergeEvidence(
	base: AuditEvidence | undefined,
	update: AuditEvidence,
): AuditEvidence {
	return { ...base, ...update };
}

export function classifyScenarioFailure(
	errorMessage: string | undefined,
): AutomationFailureClassification {
	const message = errorMessage?.toLowerCase() ?? '';

	if (!message) return 'product_failure';

	if (
		/no such element|element not found|failed to find element|waiting for selector|selector/.test(
			message,
		)
	) {
		return 'selector_drift';
	}

	if (
		/econnreset|enotfound|net::err|socket hang up|device offline|simulator|emulator|appium|session deleted because of page crash|unable to create session|timed out waiting for app launch|keeps stopping/.test(
			message,
		)
	) {
		return 'environment_issue';
	}

	if (
		/timeout|timed out|target closed|page closed|context closed|stale element|detached|intercepted|another element would receive/.test(
			message,
		)
	) {
		return 'automation_flake';
	}

	return 'product_failure';
}

export async function persistAutomationAuditTrail(
	scenario: ITestCaseHookParameter,
	auditTrail: AutomationAuditTrail,
): Promise<string> {
	const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
	const fileName = `${timestamp}-${slugify(scenario.pickle.name || 'scenario')}.json`;
	const outputPath = joinPath(AUDIT_RESULTS_DIR, fileName);

	await mkdir(AUDIT_RESULTS_DIR, { recursive: true });
	await writeFile(
		outputPath,
		`${JSON.stringify(auditTrail, null, 2)}\n`,
		'utf8',
	);

	return outputPath;
}
