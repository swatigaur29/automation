import { RUNTIME } from '#support/config/runtime.config';

function optionalNumber(value: string | undefined): number | undefined {
	if (!value) return undefined;

	const parsed = Number(value);
	if (!Number.isFinite(parsed) || parsed <= 0) {
		throw new Error(`API fixture numeric config must be positive: ${value}`);
	}

	return parsed;
}

function defaultRunId(): string {
	const source =
		process.env.GITHUB_RUN_ID ??
		process.env.BUILD_ID ??
		process.env.USER ??
		'local';

	return `qa-${source}-${Date.now()}`;
}

export const API_FIXTURES = Object.freeze({
	baseUrl: process.env.API_FIXTURE_BASE_URL ?? RUNTIME.mobileApi,
	cleanupTimeoutMs: optionalNumber(process.env.API_FIXTURE_CLEANUP_TIMEOUT_MS),
	runId: process.env.API_FIXTURE_RUN_ID ?? defaultRunId(),
});
