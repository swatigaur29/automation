import {
	type HttpRequestOptions,
	httpRequest,
} from '#drivers/common/http-client';
import { API_FIXTURES } from '#support/config/api-fixtures.config';

export type ApiFixtureKind =
	| 'account'
	| 'listing'
	| 'order'
	| 'payment-method'
	| 'resale'
	| 'ticket';

export type ApiFixtureRecord = {
	readonly createdAt: string;
	readonly id: string;
	readonly kind: ApiFixtureKind;
	readonly metadata?: Readonly<Record<string, string>>;
	readonly owner: string;
};

export type ApiFixtureCleanupResult = {
	fixture: ApiFixtureRecord;
	message?: string;
	status: 'cleaned' | 'failed' | 'skipped';
};

type CleanupHandler = (signal: AbortSignal) => Promise<void>;

type RegisteredFixture = {
	cleanup?: CleanupHandler;
	record: ApiFixtureRecord;
};

export type ApiFixtureManagerOptions = {
	baseUrl?: string;
	cleanupTimeoutMs?: number;
	owner?: string;
	runId?: string;
};

const LOCALHOST_NAMES = new Set(['127.0.0.1', '::1', 'localhost']);
const NON_PRODUCTION_ENV_NAMES = new Set([
	'development',
	'mobile-testing',
	'qa',
	'staging',
	'testing',
]);
const DEFAULT_CLEANUP_TIMEOUT_MS = 10_000;

export class ApiFixtureManager {
	readonly baseUrl: string;
	readonly owner: string;
	readonly runId: string;

	#cleanupTimeoutMs: number;
	#fixtures: RegisteredFixture[] = [];

	constructor(options: ApiFixtureManagerOptions = {}) {
		const baseUrl = options.baseUrl ?? API_FIXTURES.baseUrl;

		if (!baseUrl) {
			throw new Error(
				'API fixture base URL is required. Set API_FIXTURE_BASE_URL or MOBILE_API.',
			);
		}

		assertNonProductionApiBase(baseUrl);

		this.baseUrl = baseUrl.replace(/\/+$/, '');
		this.owner = options.owner ?? 'new-qa-automation';
		this.runId = options.runId ?? API_FIXTURES.runId;
		this.#cleanupTimeoutMs =
			options.cleanupTimeoutMs ??
			API_FIXTURES.cleanupTimeoutMs ??
			DEFAULT_CLEANUP_TIMEOUT_MS;
	}

	get fixtures(): ApiFixtureRecord[] {
		return this.#fixtures.map(({ record }) => record);
	}

	register(
		kind: ApiFixtureKind,
		id: string,
		options: {
			cleanup?: CleanupHandler;
			metadata?: Record<string, string>;
			owner?: string;
		} = {},
	): ApiFixtureRecord {
		const metadata = Object.freeze({
			...options.metadata,
			runId: this.runId,
		});
		const record: ApiFixtureRecord = Object.freeze({
			createdAt: new Date().toISOString(),
			id,
			kind,
			metadata,
			owner: options.owner ?? this.owner,
		});

		this.#fixtures.push({ cleanup: options.cleanup, record });

		return record;
	}

	request<T = unknown>(
		path: string,
		options: HttpRequestOptions = {},
	): Promise<T | undefined> {
		if (
			path.trim() !== path ||
			path.includes('\\') ||
			/^[a-z][a-z\d+.-]*:/i.test(path) ||
			path.startsWith('/')
		) {
			throw new Error(
				`API fixture requests must use relative paths; got ${path}`,
			);
		}

		const url = new URL(path, `${this.baseUrl}/`);

		return httpRequest<T>(url.toString(), options);
	}

	async cleanupAll(): Promise<ApiFixtureCleanupResult[]> {
		const results: ApiFixtureCleanupResult[] = [];
		const fixtures = [...this.#fixtures].reverse();
		this.#fixtures = [];

		for (const fixture of fixtures) {
			if (!fixture.cleanup) {
				results.push({ fixture: fixture.record, status: 'skipped' });
				continue;
			}

			const abortController = new AbortController();
			let cleanupTimer: ReturnType<typeof setTimeout> | undefined;
			const timeoutError = new Error(
				`Cleanup timed out after ${this.#cleanupTimeoutMs}ms`,
			);

			try {
				await Promise.race([
					fixture.cleanup(abortController.signal),
					new Promise<never>((_, reject) => {
						cleanupTimer = setTimeout(() => {
							abortController.abort(timeoutError);
							reject(timeoutError);
						}, this.#cleanupTimeoutMs);
					}),
				]);

				results.push({ fixture: fixture.record, status: 'cleaned' });
			} catch (error) {
				results.push({
					fixture: fixture.record,
					message: error instanceof Error ? error.message : String(error),
					status: 'failed',
				});
			} finally {
				if (cleanupTimer) clearTimeout(cleanupTimer);
			}
		}

		return results;
	}
}

export function assertNonProductionApiBase(baseUrl: string): void {
	const hostname = new URL(baseUrl).hostname.toLowerCase();

	if (isNonProductionApiHost(hostname)) return;

	throw new Error(
		`API fixture base URL must be non-production; refusing to use ${baseUrl}`,
	);
}

function isNonProductionApiHost(hostname: string): boolean {
	if (LOCALHOST_NAMES.has(hostname)) return true;

	return hostname.split('.').some((label) => {
		if (NON_PRODUCTION_ENV_NAMES.has(label)) return true;

		for (const environment of NON_PRODUCTION_ENV_NAMES) {
			if (
				label === `mobile-${environment}` ||
				label.endsWith(`-${environment}`) ||
				label.startsWith(`${environment}-`)
			) {
				return true;
			}
		}

		return false;
	});
}

export function createApiFixtureManager(
	options: ApiFixtureManagerOptions = {},
): ApiFixtureManager {
	return new ApiFixtureManager(options);
}
