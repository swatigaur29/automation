import { AsyncLocalStorage } from 'node:async_hooks';
import { constants } from 'node:fs';
import { access } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { Platform } from './runtime.config';

const env = process.env;

export const REUSABLE_STATE = Object.freeze({
	disabledTag: env.REUSABLE_STATE_DISABLED_TAG ?? '@isolated-state',
	resetTag: env.REUSABLE_STATE_RESET_TAG ?? '@reset-state',
	reuseTag: env.REUSABLE_STATE_TAG ?? '@reuse-state',
	webStorageStatePath:
		env.WEB_REUSABLE_STATE_PATH ?? env.WEB_STORAGE_STATE_PATH,
});

const scenarioTagsStorage = new AsyncLocalStorage<ReadonlySet<string>>();

export function withReusableStateScenarioTags<T>(
	tags: readonly string[],
	callback: () => Promise<T>,
): Promise<T> {
	return scenarioTagsStorage.run(new Set(tags), callback);
}

function scenarioRequestsReusableState(tags: ReadonlySet<string>): boolean {
	return (
		tags.has(REUSABLE_STATE.reuseTag) &&
		!tags.has(REUSABLE_STATE.resetTag) &&
		!tags.has(REUSABLE_STATE.disabledTag)
	);
}

export function shouldUseReusableWebState(tags?: readonly string[]): boolean {
	const scenarioTags = tags ? new Set(tags) : scenarioTagsStorage.getStore();
	return Boolean(
		scenarioTags &&
			REUSABLE_STATE.webStorageStatePath &&
			scenarioRequestsReusableState(scenarioTags),
	);
}

export function shouldResetAppState(
	platform: Platform,
	tags: readonly string[],
): boolean {
	if (platform === 'native') return false;
	return !scenarioRequestsReusableState(new Set(tags));
}

export async function resolveReusableWebStorageState(): Promise<
	string | undefined
> {
	if (!shouldUseReusableWebState()) return undefined;

	const storageStatePath = REUSABLE_STATE.webStorageStatePath;
	if (!storageStatePath) return undefined;

	const resolvedPath = resolve(storageStatePath);
	try {
		await access(resolvedPath, constants.R_OK);
		return resolvedPath;
	} catch {
		console.warn(
			`Reusable web storage state was requested, but '${resolvedPath}' is not readable. Continuing with a clean browser context.`,
		);
		return undefined;
	}
}
