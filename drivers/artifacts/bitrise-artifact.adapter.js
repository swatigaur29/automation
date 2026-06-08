import { execFile } from 'node:child_process';
import { createWriteStream } from 'node:fs';
import {
	access,
	cp,
	mkdir,
	mkdtemp,
	readdir,
	readFile,
	rm,
	stat,
	writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import {
	basename,
	dirname,
	extname,
	join as joinPath,
	resolve,
} from 'node:path';
import { pipeline } from 'node:stream/promises';
import { promisify } from 'node:util';
import { isRecord } from '../../utils/object.utils.js';
import { loadBitriseHostConfig } from './bitrise.config.js';

/**
 * @typedef {'Android' | 'iOS'} PlatformName
 *
 * @typedef {Object} BitriseEnvironmentEntry
 * @property {string} [env_key]
 * @property {string} [key]
 * @property {string} [mapped_to]
 * @property {unknown} [value]
 *
 * @typedef {Object} BitriseBuildParams
 * @property {BitriseEnvironmentEntry[] | null | undefined} [environments]
 *
 * @typedef {Object} BitriseArtifactDetail
 * @property {BitriseArtifactMeta | null} [artifact_meta]
 * @property {string} [artifact_type]
 * @property {string | null} [expiring_download_url]
 * @property {string | null} [filename]
 * @property {string} slug
 * @property {string | null} [title]
 *
 * @typedef {Object} BitriseArtifactSummary
 * @property {string} [artifact_type]
 * @property {string | null} [filename]
 * @property {string} slug
 * @property {string | null} [title]
 *
 * @typedef {Object} ArtifactSelectionOptions
 * @property {string} apiBase
 * @property {string} apiToken
 * @property {string} appSlug
 * @property {string | null} [artifactPattern]
 * @property {BitriseBuild} build
 * @property {string | null} [desiredVersion]
 * @property {IosTarget | null} [iosTarget]
 * @property {PlatformName} platform
 *
 * @typedef {Object} ArtifactBinaryOptions
 * @property {BitriseArtifactDetail} artifact
 * @property {string} filename
 * @property {string} targetPath
 *
 * @typedef {Object} EnsureArtifactOptions
 * @property {string} appSlug
 * @property {BitriseArtifactDetail} artifact
 * @property {BitriseBuild} build
 * @property {string} downloadRoot
 * @property {string | null} desiredVersion
 * @property {IosTarget | null} iosTarget
 * @property {PlatformName} platform
 *
 * @typedef {Object} ArtifactMatchOptions
 * @property {string} appSlug
 * @property {string | null} [artifactPattern]
 * @property {BitriseBuild} build
 * @property {Set<string>} buildVersions
 * @property {string | null} [desiredVersion]
 * @property {IosTarget | null} [iosTarget]
 * @property {PlatformName} platform
 *
 * @typedef {Object} FetchArtifactListParams
 * @property {string} appSlug
 * @property {string} buildSlug
 *
 * @typedef {Object} OriginalBuildParams
 * @property {BitriseEnvironmentEntry[]} [environments]
 *
 * @typedef {Object} BitriseBuild
 * @property {string | null} [branch]
 * @property {string | number | null} [build_number]
 * @property {OriginalBuildParams | null} [original_build_params]
 * @property {string} slug
 * @property {string | null} [tag]
 *
 * @typedef {Object<string, unknown>} BitriseArtifactMeta
 * @property {string[] | string | null | undefined} [CFBundleSupportedPlatforms]
 * @property {Record<string, unknown> | null | undefined} [app_info]
 * @property {string | null} [bundleId]
 * @property {string | null} [bundle_identifier]
 * @property {string | null} [launcher_activity]
 * @property {string | null} [main_activity]
 * @property {string | null} [package_name]
 * @property {string[] | string | null | undefined} [supported_platforms]
 *
 * @typedef {Object} AppIdentifiers
 * @property {string} [bundleId]
 * @property {string} [launcherActivity]
 * @property {string} [packageName]
 *
 * @typedef {Object} IosSupportSummary
 * @property {boolean} device
 * @property {boolean} hasData
 * @property {boolean} simulator
 *
 * @typedef {'device' | 'simulator'} IosTarget
 *
 * @typedef {Object} IosArtifactCandidate
 * @property {BitriseArtifactDetail | BitriseArtifactSummary} artifact
 * @property {'app' | 'ipa'} kind
 *
 * @typedef {Object} IosAppInfo
 * @property {string | null | undefined} [bundleId]
 * @property {string | null | undefined} [bundleIdentifier]
 * @property {string | null | undefined} [bundle_identifier]
 * @property {string | null | undefined} [CFBundleIdentifier]
 * @property {string[] | string | null | undefined} [CFBundleSupportedPlatforms]
 * @property {string | null | undefined} [DTPlatformName]
 * @property {string | null | undefined} [launcherActivity]
 * @property {string | null | undefined} [launcher_activity]
 * @property {string | null | undefined} [package]
 * @property {string | null | undefined} [packageName]
 * @property {string | null | undefined} [package_name]
 *
 * @typedef {Object} BitriseListResponse
 * @property {unknown[] | null | undefined} [data]
 * @property {{ next?: string | null } | null | undefined} [paging]
 *
 * @typedef {Object} ResolveArtifactOptions
 * @property {string | null | undefined} [artifactPattern]
 * @property {string | null | undefined} [desiredVersion]
 * @property {IosTarget | null | undefined} [iosTarget]
 * @property {PlatformName} platform
 *
 * @typedef {Object} ArtifactMetadataInput
 * @property {string} appSlug
 * @property {BitriseArtifactDetail} artifact
 * @property {BitriseBuild} build
 * @property {string} filename
 * @property {string | null} desiredVersion
 * @property {PlatformName} platform
 *
 * @typedef {Object} ArtifactMetadataPayload
 * @property {string} appSlug
 * @property {string} artifactSlug
 * @property {string | number} buildNumber
 * @property {string} buildSlug
 * @property {string} [bundleIdentifier]
 * @property {string} downloadedAt
 * @property {string} filename
 * @property {{ device: boolean, simulator: boolean }} [iosTargetSupport]
 * @property {PlatformName} platform
 * @property {string | null} version
 */

/**
 * @typedef {import('./artifact-host.types.js').ArtifactHostAdapter} ArtifactHostAdapter
 * @typedef {import('./artifact-host.types.js').ArtifactHostFactoryOptions} ArtifactHostFactoryOptions
 * @typedef {Object} BitriseAdapterState
 * @property {string} apiBase
 * @property {string} apiToken
 * @property {string} appSlug
 * @property {string | null} artifactPattern
 * @property {string | null} desiredVersion
 * @property {string} downloadRoot
 * @property {IosTarget | null} iosTarget
 * @property {PlatformName} platform
 */

const execFileAsync = promisify(execFile);
// biome-ignore lint/security/noSecrets: Not a secret
const CF_BUNDLE_SHORT_VERSION_KEY = 'CFBundleShortVersionString';
const CF_BUNDLE_VERSION_KEY = 'CFBundleVersion';
const DOWNLOAD_TIMEOUT_MS = 60_000;
const IOS_ARTIFACT_KIND_APP = 'app';
const IOS_ARTIFACT_KIND_IPA = 'ipa';
const IOS_TARGET_DEVICE = 'device';
const IOS_TARGET_SIMULATOR = 'simulator';
const MAX_PAGES = 10;
const REQUEST_TIMEOUT_MS = 30_000;
const TEMP_DIR_PREFIX = 'ensure-native-app-';
const VERSION_SHORT_KEY = 'versionShort';

/**
 * @param {ArtifactHostFactoryOptions} options
 * @returns {ArtifactHostAdapter}
 * @throws {Error}
 */
export function createBitriseArtifactAdapter(options) {
	const state = applyAdapterOptions(options);

	return {
		buildEnvExports: ({ artifactMeta, binaryPath }) =>
			buildEnvExports({
				artifactMeta: /** @type {BitriseArtifactMeta} */ (artifactMeta),
				binaryPath,
				desiredVersion: state.desiredVersion,
				platform: state.platform,
			}),
		ensureArtifactDownloaded: ({ artifact, build }) =>
			ensureArtifactDownloaded({
				appSlug: state.appSlug,
				artifact: /** @type {BitriseArtifactDetail} */ (artifact),
				build: /** @type {BitriseBuild} */ (build),
				desiredVersion: state.desiredVersion,
				downloadRoot: state.downloadRoot,
				iosTarget: state.iosTarget,
				platform: state.platform,
			}),
		prepareBinaryForTarget: ({ binaryPath }) =>
			prepareBinaryForTarget({
				binaryPath,
				iosTarget: state.iosTarget,
				platform: state.platform,
			}),
		resolveArtifact: () =>
			resolveArtifact({
				apiBase: state.apiBase,
				apiToken: state.apiToken,
				appSlug: state.appSlug,
				artifactPattern: state.artifactPattern ?? undefined,
				desiredVersion: state.desiredVersion ?? undefined,
				iosTarget: state.iosTarget,
				platform: state.platform,
			}),
	};
}

/**
 * @param {ArtifactHostFactoryOptions} options
 * @returns {BitriseAdapterState}
 * @throws {Error}
 */
function applyAdapterOptions(options) {
	if (!isPlatformName(options?.platform)) {
		throw new Error('Bitrise adapter requires a valid platform.');
	}

	if (!options?.downloadRoot) {
		throw new Error('Bitrise adapter requires a download directory.');
	}

	const hostConfig = loadBitriseHostConfig(options.platform);

	return {
		apiBase: hostConfig.apiBase,
		apiToken: hostConfig.apiToken,
		appSlug: hostConfig.appSlug,
		artifactPattern: hostConfig.artifactPattern ?? null,
		desiredVersion: normalizeVersion(options.desiredVersion ?? null),
		downloadRoot: options.downloadRoot,
		iosTarget: options.platform === 'iOS' ? (options.iosTarget ?? null) : null,
		platform: options.platform,
	};
}

/**
 * @param {unknown} value
 * @returns {value is PlatformName}
 */
function isPlatformName(value) {
	switch (value) {
		case 'Android':
		case 'iOS':
			return true;
	}

	return false;
}

/**
 * @param {string} path
 * @returns {Promise<void>}
 * @throws {Error}
 */
async function ensureDirectory(path) {
	await mkdir(path, { recursive: true });
}

/**
 * @param {string} path
 * @returns {Promise<boolean>}
 * @throws {Error}
 */
async function fileExists(path) {
	try {
		await access(path);

		return true;
	} catch {
		return false;
	}
}

/**
 * @typedef {unknown} Response
 * @param {string} pathname
 * @param {{ apiBase: string; apiToken: string }} client
 * @param {{ headers?: Record<string, string> }} [init]
 * @returns {Promise<Response>}
 * @throws {Error}
 */
async function fetchJson(pathname, { apiBase, apiToken }, init) {
	const base = apiBase.endsWith('/') ? apiBase : `${apiBase}/`;

	const path = String(pathname).replace(/^\//, ''); // <-- important
	const url = new URL(path, base);

	const response = await fetch(url, {
		...init,
		headers: {
			Accept: 'application/json',
			Authorization: apiToken,
			...(init?.headers ?? {}),
		},
		signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
	});

	if (response.ok) return response.json();

	const text = await response.text().catch(() => '');

	throw new Error(
		`Bitrise API request failed: ${response.status} ${response.statusText} ${text}`.trim(),
	);
}

/**
 * @param {{ appSlug: string; next?: string | null; limit?: number; apiBase: string; apiToken: string }} params
 * @returns {Promise<{ builds: BitriseBuild[]; next: string | null }>}
 * @throws {Error}
 */
async function fetchBuilds({
	appSlug,
	next: cursor,
	limit = 25,
	apiBase,
	apiToken,
}) {
	const params = new URLSearchParams({
		limit: String(limit),
		order: 'desc',
		sort_by: 'created_at',
		status: '1',
	});

	if (cursor) params.set('next', cursor);

	const data = await fetchJson(`/apps/${appSlug}/builds?${params.toString()}`, {
		apiBase,
		apiToken,
	});

	if (!isRecord(data)) {
		return { builds: [], next: null };
	}

	const builds = Array.isArray(data.data)
		? data.data.filter(isBitriseBuild)
		: [];

	const nextCursor =
		isRecord(data.paging) && typeof data.paging.next === 'string'
			? data.paging.next
			: null;

	return { builds, next: nextCursor };
}

/**
 * @param {unknown} value
 * @returns {string | null}
 */
function normalizeVersion(value) {
	switch (value) {
		case null:
		case undefined:
			return null;
	}

	const trimmed = String(value).trim();

	return trimmed.length ? trimmed : null;
}

/**
 * @param {unknown} value
 * @returns {value is string | null | undefined}
 */
function isNullableString(value) {
	switch (value) {
		case null:
		case undefined:
			return true;
	}

	return typeof value === 'string';
}

/**
 * @param {unknown} value
 * @returns {value is string | number | null | undefined}
 */
function isNullableStringOrNumber(value) {
	if (isNullableString(value)) return true;

	return typeof value === 'number';
}

/**
 * @param {unknown} value
 * @returns {value is BitriseBuild}
 */
function isBitriseBuild(value) {
	if (!isRecord(value)) return false;
	if (typeof value.slug !== 'string') return false;
	if (!isNullableString(value.branch)) return false;
	if (!isNullableStringOrNumber(value.build_number)) return false;
	if (!isNullableString(value.tag)) return false;
	if (value.original_build_params === null) return true;
	if (value.original_build_params === undefined) return true;

	return isRecord(value.original_build_params);
}

/**
 * @param {unknown} value
 * @returns {value is BitriseArtifactSummary}
 */
function isBitriseArtifactSummary(value) {
	if (!isRecord(value)) return false;
	if (typeof value.slug !== 'string') return false;
	if (!isNullableString(value.artifact_type)) return false;
	if (!isNullableString(value.filename)) return false;

	return isNullableString(value.title);
}

/**
 * @param {unknown} value
 * @returns {value is BitriseArtifactDetail}
 */
function isBitriseArtifactDetail(value) {
	if (!isRecord(value)) return false;
	if (typeof value.slug !== 'string') return false;
	if (!isNullableString(value.artifact_type)) return false;
	if (!isNullableString(value.filename)) return false;
	if (!isNullableString(value.title)) return false;
	if (!isNullableString(value.expiring_download_url)) return false;
	if (value.artifact_meta === null) return true;
	if (value.artifact_meta === undefined) return true;

	return isRecord(value.artifact_meta);
}

/**
 * @param {Set<string>} target
 * @param {unknown} value
 * @returns {void}
 */
function addVersionCandidate(target, value) {
	const normalized = normalizeVersion(value);

	if (normalized) {
		target.add(normalized);
	}
}

/**
 * @param {BitriseBuild} build
 * @returns {string[]}
 */
function extractVersionEnvironmentValues(build) {
	if (!isRecord(build)) return [];

	/** @type {OriginalBuildParams | undefined} */
	const params = build.original_build_params || undefined;
	const envs = Array.isArray(params?.environments) ? params.environments : [];

	const values = [];

	for (const entry of envs) {
		if (!isRecord(entry)) continue;

		const key = entry.mapped_to ?? entry.key ?? entry.env_key ?? '';
		const normalized = normalizeVersion(entry.value);

		if (!normalized) continue;

		if (!key || /version|build/i.test(String(key))) {
			values.push(normalized);
		}
	}

	return values;
}

/**
 * @param {Iterable<unknown> | unknown[]} candidates
 * @returns {string | undefined}
 */
function selectFirstNormalized(candidates) {
	for (const candidate of candidates) {
		const normalized = normalizeVersion(candidate);

		if (normalized) return normalized;
	}

	return undefined;
}

/**
 * @param {BitriseBuild} build
 * @returns {Set<string>}
 */
function collectBuildVersionCandidates(build) {
	const candidates = new Set();

	if (!isRecord(build)) return candidates;

	for (const value of [build.tag, build.branch, build.build_number]) {
		addVersionCandidate(candidates, value);
	}

	for (const value of extractVersionEnvironmentValues(build)) {
		candidates.add(value);
	}

	return candidates;
}

/**
 * @param {BitriseArtifactSummary | BitriseArtifactDetail} artifact
 * @param {string | null | undefined} pattern
 * @returns {boolean}
 */
function matchesArtifactPattern(artifact, pattern) {
	if (!pattern) return true;
	if (!artifact || typeof artifact !== 'object') return false;

	const regex = new RegExp(pattern);
	const candidateFields = [
		artifact.title,
		artifact.slug,
		artifact.filename,
		artifact.artifact_type,
	];

	return candidateFields.some((field) => {
		if (typeof field !== 'string') return false;

		return regex.test(field);
	});
}

/**
 * @param {string} field
 * @returns {boolean}
 */
function hasSimulatorArtifactHint(field) {
	if (field.includes('simulator')) return true;
	if (field.endsWith('.app.zip')) return true;

	return field.includes('.app');
}

/**
 * @param {BitriseArtifactSummary | BitriseArtifactDetail} artifact
 * @returns {'app' | 'ipa' | null}
 */
function detectIosArtifactKind(artifact) {
	if (!artifact) return null;
	if (typeof artifact !== 'object') return null;

	const type =
		typeof artifact.artifact_type === 'string'
			? artifact.artifact_type.toLowerCase()
			: '';

	switch (type) {
		case 'app':
		case 'ios-app':
			return IOS_ARTIFACT_KIND_APP;

		case 'ios-ipa':
		case 'ipa':
			return IOS_ARTIFACT_KIND_IPA;
	}

	const filename =
		typeof artifact.filename === 'string' ? artifact.filename : undefined;

	const candidateFields = [filename, artifact.title, artifact.slug]
		.filter((field) => typeof field === 'string')
		.map((field) => String(field).toLowerCase());

	const extension = filename ? extname(filename).toLowerCase() : '';

	switch (extension) {
		case '.app':
			return IOS_ARTIFACT_KIND_APP;
		case '.ipa':
			return IOS_ARTIFACT_KIND_IPA;
		case '.zip': {
			const hintsSimulator = candidateFields.some(hasSimulatorArtifactHint);

			if (hintsSimulator) return IOS_ARTIFACT_KIND_APP;

			break;
		}
	}

	return null;
}

/**
 * @param {(BitriseArtifactSummary | BitriseArtifactDetail) | null | undefined} artifact
 * @returns {boolean}
 */
function isAndroidArtifactCandidate(artifact) {
	if (!artifact) return false;
	if (typeof artifact !== 'object') return false;
	if (artifact.artifact_type === 'android-apk') return true;
	if (typeof artifact.filename !== 'string') return false;

	return extname(artifact.filename).toLowerCase() === '.apk';
}

/**
 * @param {(BitriseArtifactSummary | BitriseArtifactDetail)[]} artifacts
 * @param {PlatformName} platform
 * @param {IosTarget | null | undefined} iosTarget
 * @returns {(BitriseArtifactSummary | BitriseArtifactDetail)[]}
 * @throws {TypeError}
 */
function filterArtifactsByPlatform(artifacts, platform, iosTarget) {
	switch (platform) {
		case 'Android':
			return artifacts.filter(isAndroidArtifactCandidate);

		case 'iOS': {
			/** @type {IosArtifactCandidate[]} */
			const iosArtifacts = [];

			for (const artifact of artifacts) {
				const kind = detectIosArtifactKind(artifact);
				if (!kind) continue;

				iosArtifacts.push({ artifact, kind });
			}

			if (iosArtifacts.length === 0) return [];
			if (!iosTarget) return iosArtifacts.map((entry) => entry.artifact);

			const desiredKind =
				iosTarget === IOS_TARGET_SIMULATOR
					? IOS_ARTIFACT_KIND_APP
					: IOS_ARTIFACT_KIND_IPA;

			const preferred = iosArtifacts
				.filter(
					/**
					 * @param {IosArtifactCandidate} entry
					 * @returns {boolean}
					 */
					(entry) => entry.kind === desiredKind,
				)
				.map((entry) => entry.artifact);

			if (preferred.length > 0) return preferred;

			return iosArtifacts.map((entry) => entry.artifact);
		}
	}

	return [];
}

/**
 * @param {BitriseArtifactMeta} meta
 * @returns {string[]}
 */
function collectArtifactVersions(meta) {
	if (!meta) return [];
	if (typeof meta !== 'object') return [];

	const versions = new Set();

	for (const key of [
		'version',
		'version_short',
		'short_version',
		'build_version',
		'build',
		'version_name',
		'version_code',
	]) {
		const candidate = normalizeVersion(meta[key]);

		if (candidate) versions.add(candidate);
	}

	const appInfo = isRecord(meta.app_info) ? meta.app_info : null;

	if (!appInfo) {
		return [...versions];
	}

	for (const key of [
		'version',
		VERSION_SHORT_KEY,
		'version_short',
		'short_version',
		CF_BUNDLE_VERSION_KEY,
		CF_BUNDLE_SHORT_VERSION_KEY,
		'versionName',
		'versionCode',
	]) {
		const candidate = normalizeVersion(appInfo[key]);
		if (candidate) versions.add(candidate);
	}

	return [...versions];
}

/**
 * @param {PlatformName} platform
 * @param {BitriseArtifactMeta} meta
 * @returns {AppIdentifiers}
 */
function extractAppIdentifiers(platform, meta) {
	if (!isRecord(meta)) return {};

	const appInfo = isRecord(meta.app_info) ? meta.app_info : undefined;

	const bundleCandidates = [
		meta.bundle_identifier,
		meta.bundleId,
		appInfo?.bundleIdentifier,
		appInfo?.bundle_identifier,
		appInfo?.bundleId,
		appInfo?.CFBundleIdentifier,
	];

	const packageCandidates = [
		meta.package_name,
		appInfo?.packageName,
		appInfo?.package_name,
		appInfo?.package,
	];

	const activityCandidates = [
		meta.launcher_activity,
		appInfo?.launcherActivity,
		appInfo?.launcher_activity,
		meta.main_activity,
	];

	const identifiers = {};

	switch (platform) {
		case 'Android': {
			const packageName = selectFirstNormalized(packageCandidates);

			if (packageName) identifiers.packageName = packageName;

			const launcherActivity = selectFirstNormalized(activityCandidates);

			if (launcherActivity) identifiers.launcherActivity = launcherActivity;

			break;
		}

		case 'iOS': {
			const bundleId = selectFirstNormalized(bundleCandidates);

			if (bundleId) identifiers.bundleId = bundleId;

			break;
		}
	}

	return identifiers;
}

/**
 * @param {{ appSlug: string; buildSlug: string; apiBase: string; apiToken: string }} params
 * @returns {Promise<BitriseArtifactSummary[]>}
 */
async function fetchArtifacts({ appSlug, buildSlug, apiBase, apiToken }) {
	const data = await fetchJson(
		`/apps/${appSlug}/builds/${buildSlug}/artifacts`,
		{ apiBase, apiToken },
	);

	if (!isRecord(data)) return [];
	if (!Array.isArray(data.data)) return [];

	return data.data.filter(isBitriseArtifactSummary);
}

/**
 * @param {{ appSlug: string; buildSlug: string; artifactSlug: string; apiBase: string; apiToken: string }} params
 * @returns {Promise<BitriseArtifactDetail>}
 */
async function fetchArtifactDetail({
	appSlug,
	buildSlug,
	artifactSlug,
	apiBase,
	apiToken,
}) {
	const data = await fetchJson(
		`/apps/${appSlug}/builds/${buildSlug}/artifacts/${artifactSlug}`,
		{ apiBase, apiToken },
	);

	if (!isRecord(data) || !isBitriseArtifactDetail(data.data)) {
		throw new Error('Unexpected Bitrise artifact response payload.');
	}

	return data.data;
}

/**
 * @param {{ artifactMeta: BitriseArtifactMeta; desiredVersion?: string | null; buildVersions: Set<string> }} params
 * @returns {boolean}
 */
function artifactMatchesDesiredVersion({
	artifactMeta,
	desiredVersion,
	buildVersions,
}) {
	if (!desiredVersion) return true;
	if (buildVersions.has(desiredVersion)) return true;

	const artifactVersions = collectArtifactVersions(artifactMeta);

	return artifactVersions.includes(desiredVersion);
}

/**
 * @param {unknown} value
 * @returns {string[]}
 */
function toStringArray(value) {
	if (value === null) return [];
	if (value === undefined) return [];

	if (Array.isArray(value)) {
		return value
			.map((entry) => String(entry).trim())
			.filter((entry) => entry.length > 0);
	}

	const normalized = String(value).trim();

	return normalized.length > 0 ? [normalized] : [];
}

/**
 * @param {BitriseArtifactMeta} meta
 * @returns {string[]}
 */
function extractIosSupportedPlatforms(meta) {
	if (!isRecord(meta)) return [];

	const appInfo = isRecord(meta.app_info) ? meta.app_info : undefined;
	const seen = new Set();

	for (const candidate of [
		appInfo?.CFBundleSupportedPlatforms,
		appInfo?.DTPlatformName,
		meta.CFBundleSupportedPlatforms,
		meta.supported_platforms,
	]) {
		for (const entry of toStringArray(candidate)) {
			seen.add(entry);
		}
	}

	return [...seen];
}

/**
 * @param {string} value
 * @returns {boolean}
 */
function isSimulatorPlatformValue(value) {
	return value.includes('simulator');
}

/**
 * @param {string} value
 * @returns {boolean}
 */
function isDevicePlatformValue(value) {
	if (value.includes('iphoneos')) return true;
	if (value === 'ios') return true;

	return value.endsWith('os');
}

/**
 * @param {BitriseArtifactMeta} meta
 * @returns {{ hasData: boolean; supportsDevice: boolean; supportsSimulator: boolean }}
 */
function analyzeIosPlatformSupport(meta) {
	const platforms = extractIosSupportedPlatforms(meta);
	const normalized = platforms.map((value) => value.toLowerCase());
	const supportsSimulator = normalized.some(isSimulatorPlatformValue);
	const supportsDevice = normalized.some(isDevicePlatformValue);

	return {
		hasData: platforms.length > 0,
		supportsDevice,
		supportsSimulator,
	};
}

/**
 * @param {string} root
 * @returns {Promise<string | null>}
 */
async function findAppBundle(root) {
	let entries;

	try {
		entries = await readdir(root, { withFileTypes: true });
	} catch {
		return null;
	}

	for (const entry of entries) {
		if (entry.isDirectory() && entry.name.endsWith('.app')) {
			return joinPath(root, entry.name);
		}
	}

	for (const entry of entries) {
		if (!entry.isDirectory()) continue;
		if (entry.name === 'Symbols' || entry.name === '__MACOSX') continue;

		const nested = await findAppBundle(joinPath(root, entry.name));

		if (nested) return nested;
	}

	return null;
}

/**
 * @param {string} bundlePath
 * @returns {Promise<any | null>}
 */
async function readInfoPlist(bundlePath) {
	const infoPath = joinPath(bundlePath, 'Info.plist');

	try {
		// cspell: ignoreWords plutil
		const { stdout } = await execFileAsync('plutil', [
			'-convert',
			'json',
			'-o',
			'-',
			infoPath,
		]);

		if (!stdout) return null;

		return JSON.parse(stdout);
	} catch {
		return null;
	}
}

/**
 * @param {string} appPath
 * @returns {Promise<any | null>}
 * @throws {Error | TypeError}
 */
async function resolveIosBundleInfo(appPath) {
	let fileStat;

	try {
		fileStat = await stat(appPath);
	} catch {
		return null;
	}

	if (fileStat.isDirectory()) return await readInfoPlist(appPath);
	if (!fileStat.isFile()) return null;

	const extension = extname(appPath).toLowerCase();
	const supportedArchives = new Set(['.ipa', '.zip']);

	if (!supportedArchives.has(extension)) return null;

	const tempRoot = await mkdtemp(joinPath(tmpdir(), TEMP_DIR_PREFIX));

	try {
		await execFileAsync('unzip', ['-qq', appPath, '-d', tempRoot]);

		const bundleRoot =
			(await findAppBundle(joinPath(tempRoot, 'Payload'))) ??
			(await findAppBundle(tempRoot));

		if (!bundleRoot) return null;

		return await readInfoPlist(bundleRoot);
	} catch {
		return null;
	} finally {
		try {
			await rm(tempRoot, { force: true, recursive: true });
		} catch {
			// Ignore cleanup errors
		}
	}
}

/**
 * @param {BitriseArtifactMeta} meta
 * @param {any} info
 * @returns {BitriseArtifactMeta}
 */
function mergeIosBundleInfo(meta, info) {
	const result = isRecord(meta) ? { ...meta } : {};
	const appInfo = isRecord(result.app_info) ? { ...result.app_info } : {};

	if (!isRecord(info)) return result;

	for (const [key, value] of Object.entries(info)) {
		if (appInfo[key] === undefined) {
			appInfo[key] = value;
		}
	}

	if (Object.keys(appInfo).length > 0) {
		result.app_info = appInfo;
	}

	const bundleId =
		typeof info.CFBundleIdentifier === 'string'
			? info.CFBundleIdentifier
			: undefined;

	if (!bundleId) return result;
	if (!result.bundle_identifier) result.bundle_identifier = bundleId;
	if (!result.bundleId) result.bundleId = bundleId;

	return result;
}

/**
 * @param {BitriseArtifactMeta} meta
 * @param {string} binaryPath
 * @returns {Promise<BitriseArtifactMeta>}
 * @throws {Error | TypeError}
 */
async function enrichIosArtifactMeta(meta, binaryPath) {
	const current = isRecord(meta) ? meta : {};
	const support = analyzeIosPlatformSupport(current);
	const hasBundleId =
		typeof current.bundle_identifier === 'string' ||
		typeof current.bundleId === 'string';

	if (support.hasData && hasBundleId) return current;

	const bundleInfo = await resolveIosBundleInfo(binaryPath);

	if (!bundleInfo) return current;

	return mergeIosBundleInfo(current, bundleInfo);
}

/**
 * @param {BitriseArtifactMeta} meta
 * @param {IosTarget | null | undefined} target
 * @returns {{ isMatch: boolean; considerFallback: boolean }}
 */
function evaluateIosArtifactMatch(meta, target) {
	if (!target) return { considerFallback: false, isMatch: true };

	const support = analyzeIosPlatformSupport(meta);

	if (!support.hasData) return { considerFallback: true, isMatch: false };

	if (target === IOS_TARGET_SIMULATOR)
		return { considerFallback: false, isMatch: support.supportsSimulator };

	if (target === IOS_TARGET_DEVICE)
		return { considerFallback: false, isMatch: support.supportsDevice };

	return { considerFallback: false, isMatch: true };
}

/**
 * @param {ArtifactSelectionOptions} params
 * @returns {Promise<{ artifact: BitriseArtifactDetail; build: BitriseBuild } | null>}
 * @throws {Error}
 */
async function findArtifactForBuild({
	appSlug,
	artifactPattern,
	build,
	desiredVersion,
	platform,
	iosTarget,
	apiBase,
	apiToken,
}) {
	const buildVersions = collectBuildVersionCandidates(build);
	const artifacts = await fetchArtifacts({
		apiBase,
		apiToken,
		appSlug,
		buildSlug: build.slug,
	});

	const platformArtifacts = filterArtifactsByPlatform(
		artifacts,
		platform,
		iosTarget,
	).filter(
		/**
		 * @param {(BitriseArtifactSummary | BitriseArtifactDetail)} artifact
		 * @returns {boolean}
		 */
		(artifact) => matchesArtifactPattern(artifact, artifactPattern),
	);

	let fallback = null;

	for (const summary of platformArtifacts) {
		const detail = await fetchArtifactDetail({
			apiBase,
			apiToken,
			appSlug,
			artifactSlug: summary.slug,
			buildSlug: build.slug,
		});
		const meta = detail.artifact_meta ?? {};

		const matchesDesired = artifactMatchesDesiredVersion({
			artifactMeta: meta,
			buildVersions,
			desiredVersion,
		});

		if (!matchesDesired) continue;

		if (platform === 'iOS') {
			const evalRes = evaluateIosArtifactMatch(meta, iosTarget);

			if (evalRes.isMatch) return { artifact: detail, build };

			if (evalRes.considerFallback && !fallback)
				fallback = { artifact: detail, build };

			continue;
		}

		return { artifact: detail, build };
	}

	return fallback;
}

/**
 * @param {{ apiBase: string; apiToken: string; appSlug: string; artifactPattern?: string | null; desiredVersion?: string | null; iosTarget: IosTarget | null; platform: PlatformName }} params
 * @returns {Promise<{ artifact: BitriseArtifactDetail; build: BitriseBuild }>}
 * @throws {Error}
 */
async function resolveArtifact({
	apiBase,
	apiToken,
	appSlug,
	artifactPattern,
	desiredVersion,
	iosTarget,
	platform,
}) {
	const resolvedPlatform = platform;

	if (!isPlatformName(resolvedPlatform)) {
		throw new Error('resolveArtifact requires a valid platform.');
	}

	let cursor;

	for (let page = 0; page < MAX_PAGES; page += 1) {
		const { builds, next } = await fetchBuilds({
			apiBase,
			apiToken,
			appSlug,
			next: cursor,
		});

		if (!Array.isArray(builds)) break;
		if (builds.length === 0) break;

		for (const build of builds) {
			const result = await findArtifactForBuild({
				apiBase,
				apiToken,
				appSlug,
				artifactPattern,
				build,
				desiredVersion,
				iosTarget,
				platform: resolvedPlatform,
			});

			if (result) return result;
		}

		if (!next) break;

		cursor = next;
	}

	throw new Error(
		desiredVersion
			? `Unable to locate a ${resolvedPlatform} artifact matching version '${desiredVersion}'.`
			: `Unable to locate a ${resolvedPlatform} artifact on Bitrise.`,
	);
}

/**
 * @param {string | null | undefined} filename
 * @param {PlatformName} platform
 * @param {string} fallbackSlug
 * @returns {string}
 */
function sanitizeFilename(filename, platform, fallbackSlug) {
	if (typeof filename === 'string' && filename.trim().length > 0) {
		return filename.trim();
	}

	const extension = platform === 'Android' ? '.apk' : '.ipa';

	return `${platform.toLowerCase()}-${fallbackSlug}${extension}`;
}

/**
 * @param {string} targetPath
 * @returns {Promise<string | undefined>}
 * @throws {Error}
 */
async function getExistingArtifactSlug(targetPath) {
	if (!(await fileExists(targetPath))) return undefined;

	const metaPath = `${targetPath}.metadata.json`;

	if (!(await fileExists(metaPath))) return undefined;

	let meta;

	try {
		meta = JSON.parse(await readFile(metaPath, 'utf-8'));
	} catch {
		return undefined;
	}

	if (typeof meta !== 'object') return undefined;
	if (!meta) return undefined;
	if (!('artifactSlug' in meta)) return undefined;

	return String(meta.artifactSlug);
}

/**
 * @param {ArtifactBinaryOptions} params
 * @returns {Promise<void>}
 * @throws {Error}
 */
async function downloadArtifactBinary({ artifact, filename, targetPath }) {
	const existingSlug = await getExistingArtifactSlug(targetPath);

	// Skip, artifact already downloaded
	if (existingSlug === artifact.slug) return;
	// Remove existing artifact at this path
	if (existingSlug) await rm(targetPath, { force: true });

	const url = artifact.expiring_download_url;

	if (typeof url !== 'string' || url.length === 0) {
		throw new Error('Bitrise artifact is missing a download URL.');
	}

	const response = await fetch(url, {
		signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS),
	});

	if (!response.ok || !response.body) {
		throw new Error(
			`Failed to download artifact '${filename}': ${response.status} ${response.statusText}`,
		);
	}

	await pipeline(response.body, createWriteStream(targetPath));
}

/**
 * @param {ArtifactMetadataInput} params
 * @returns {ArtifactMetadataPayload}
 */
function buildArtifactMetadata({
	appSlug,
	artifact,
	build,
	filename,
	desiredVersion,
	platform,
}) {
	return {
		appSlug,
		artifactSlug: artifact.slug,
		buildNumber: build.build_number ?? '',
		buildSlug: build.slug,
		downloadedAt: new Date().toISOString(),
		filename,
		platform,
		version:
			desiredVersion ??
			collectArtifactVersions(artifact.artifact_meta ?? {})[0] ??
			null,
	};
}

/**
 * @param {string} metadataPath
 * @param {ArtifactMetadataPayload} payload
 * @returns {Promise<void>}
 * @throws {Error | TypeError}
 */
async function writeArtifactMetadata(metadataPath, payload) {
	await writeFile(metadataPath, JSON.stringify(payload, null, 2), 'utf8');
}

/**
 * @param {string} metadataPath
 * @param {ArtifactMetadataPayload} payload
 * @returns {Promise<void>}
 * @throws {Error | TypeError}
 */
async function writeGenericMetadata(metadataPath, payload) {
	await writeArtifactMetadata(metadataPath, payload);
}

/**
 * @param {string} metadataPath
 * @param {ArtifactMetadataPayload} payload
 * @param {BitriseArtifactMeta} artifactMeta
 * @param {IosTarget | null | undefined} iosTarget
 * @returns {Promise<void>}
 * @throws {Error | TypeError}
 */
async function updateIosMetadataAndValidate(
	metadataPath,
	payload,
	artifactMeta,
	iosTarget,
) {
	const identifiers = extractAppIdentifiers('iOS', artifactMeta);
	const support = analyzeIosPlatformSupport(artifactMeta);

	if (identifiers.bundleId) {
		payload.bundleIdentifier = identifiers.bundleId;
	}

	if (support.hasData) {
		payload.iosTargetSupport = {
			device: support.supportsDevice,
			simulator: support.supportsSimulator,
		};
	}

	await writeArtifactMetadata(metadataPath, payload);

	if (!support.hasData) return;

	if (iosTarget === IOS_TARGET_SIMULATOR && !support.supportsSimulator) {
		throw new Error(
			'The downloaded iOS artifact does not support simulator targets. Provide a simulator build or set APPIUM_IOS_BUILD_TARGET=device to use a physical device build.',
		);
	}

	if (iosTarget === IOS_TARGET_DEVICE && !support.supportsDevice) {
		throw new Error(
			'The downloaded iOS artifact does not support physical device targets. Provide a device build or set APPIUM_IOS_BUILD_TARGET=simulator to download a simulator build.',
		);
	}
}

/**
 * @param {EnsureArtifactOptions} params
 * @returns {Promise<{ artifactMeta: BitriseArtifactMeta; path: string }>}
 * @throws {Error | TypeError}
 */
async function ensureArtifactDownloaded({
	appSlug,
	platform,
	build,
	artifact,
	iosTarget,
	downloadRoot,
	desiredVersion,
}) {
	const filename = sanitizeFilename(
		artifact.filename ?? artifact.title,
		platform,
		artifact.slug,
	);

	await ensureDirectory(downloadRoot);
	const targetPath = resolve(downloadRoot, filename);

	await downloadArtifactBinary({
		artifact,
		filename,
		targetPath,
	});

	const metadataPath = `${targetPath}.metadata.json`;
	let artifactMeta = artifact.artifact_meta ?? {};

	if (platform === 'iOS') {
		artifactMeta = await enrichIosArtifactMeta(artifactMeta, targetPath);
	}

	const metadataPayload = buildArtifactMetadata({
		appSlug,
		artifact,
		build,
		desiredVersion,
		filename,
		platform,
	});

	if (platform === 'iOS')
		await updateIosMetadataAndValidate(
			metadataPath,
			metadataPayload,
			artifactMeta,
			iosTarget,
		);
	else await writeGenericMetadata(metadataPath, metadataPayload);

	return {
		artifactMeta,
		path: targetPath,
	};
}

/**
 * @param {{ platform: PlatformName; binaryPath: string; artifactMeta: BitriseArtifactMeta; desiredVersion: string | null }} params
 * @returns {Map<string, string>}
 */
function buildEnvExports({
	platform,
	binaryPath,
	artifactMeta,
	desiredVersion,
}) {
	const envs = new Map();

	envs.set('APPIUM_APP', binaryPath);

	const identifiers = extractAppIdentifiers(platform, artifactMeta);

	switch (platform) {
		case 'Android':
			if (identifiers.packageName) {
				envs.set('APPIUM_APP_PACKAGE', identifiers.packageName);
			}

			if (identifiers.launcherActivity) {
				envs.set('APPIUM_APP_ACTIVITY', identifiers.launcherActivity);
			}

			break;

		case 'iOS':
			if (identifiers.bundleId) {
				envs.set('APPIUM_BUNDLE_ID', identifiers.bundleId);
			}

			break;
	}

	const version =
		collectArtifactVersions(artifactMeta)[0] ??
		normalizeVersion(desiredVersion);

	if (version) {
		envs.set(`APP_${platform.toUpperCase()}_APP_VERSION`, version);
	}

	return envs;
}

/**
 * @param {{ platform: PlatformName; iosTarget: IosTarget | null; binaryPath: string }} params
 * @returns {Promise<string>}
 * @throws {Error}
 */
async function prepareBinaryForTarget({ platform, iosTarget, binaryPath }) {
	if (platform !== 'iOS') return binaryPath;
	if (iosTarget !== IOS_TARGET_SIMULATOR) return binaryPath;

	return await ensureSimulatorBinary(binaryPath);
}

/**
 * @param {string} binaryPath
 * @returns {Promise<string>}
 * @throws {Error}
 */
async function ensureSimulatorBinary(binaryPath) {
	let fileStat;

	try {
		fileStat = await stat(binaryPath);
	} catch {
		return binaryPath;
	}

	if (fileStat.isDirectory()) {
		if (binaryPath.endsWith('.app')) return binaryPath;
		const nested = await findAppBundle(binaryPath);

		return nested ?? binaryPath;
	}

	const extension = extname(binaryPath).toLowerCase();

	if (extension !== '.ipa') return await extractIosSimulatorBundle(binaryPath);

	throw new Error(
		'Simulator target requires an .app artifact, but the downloaded file is an .ipa (device build). Provide a simulator build or set APPIUM_IOS_BUILD_TARGET=device.',
	);
}

/**
 * @param {string} targetPath
 * @returns {Promise<void>}
 */
async function removeDirectoryIfExists(targetPath) {
	try {
		await rm(targetPath, { force: true, recursive: true });
	} catch {
		// no-op
	}
}

/**
 * @param {string} archivePath
 * @returns {Promise<string>}
 * @throws {Error | TypeError}
 */
async function extractIosSimulatorBundle(archivePath) {
	const tempRoot = await mkdtemp(joinPath(tmpdir(), TEMP_DIR_PREFIX));

	try {
		await execFileAsync('unzip', ['-qq', archivePath, '-d', tempRoot]);
	} catch (error) {
		throw new Error(
			`Could not execute file: ${error instanceof Error ? error.message : ''}`,
		);
	}

	const bundleRoot =
		(await findAppBundle(joinPath(tempRoot, 'Payload'))) ??
		(await findAppBundle(tempRoot));

	if (!bundleRoot) {
		throw new Error(
			'Simulator artifact did not contain an .app bundle. Verify the Bitrise artifact configuration.',
		);
	}

	const destinationRoot = resolve(dirname(archivePath), basename(bundleRoot));

	await removeDirectoryIfExists(destinationRoot);

	try {
		await cp(bundleRoot, destinationRoot, { recursive: true });
	} catch (error) {
		throw new Error(
			`Could not copy file '${bundleRoot}' to '${destinationRoot}': ${error instanceof Error ? error.message : ''}`,
		);
	} finally {
		await removeDirectoryIfExists(tempRoot);
	}

	return destinationRoot;
}
