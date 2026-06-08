/**
 * @typedef {import('./artifact-host.types.js').PlatformName} PlatformName
 */

const DEFAULT_API_BASE = 'https://api.bitrise.io/v0.1';

/**
 * @param {PlatformName} platform
 * @returns {'ANDROID' | 'IOS'}
 */
function resolvePlatformPrefix(platform) {
	return platform === 'Android' ? 'ANDROID' : 'IOS';
}

/**
 * @param {string} name
 * @param {string} [fallback]
 * @returns {string}
 */
function readEnv(name, fallback = '') {
	const value = process.env[name];

	return typeof value === 'string' ? value : fallback;
}

/**
 * @param {PlatformName} platform
 * @returns {{ apiBase: string; apiToken: string; appSlug: string; artifactPattern: string | null }}
 */
export function loadBitriseHostConfig(platform) {
	const prefix = resolvePlatformPrefix(platform);
	const apiToken =
		readEnv('BITRISE_API_TOKEN') ||
		readEnv('BITRISE_ACCESS_TOKEN') ||
		readEnv('BITRISE_TOKEN');

	if (!apiToken.trim()) {
		throw new Error(
			'BITRISE_API_TOKEN (or BITRISE_ACCESS_TOKEN / BITRISE_TOKEN) must be set to download native app binaries.',
		);
	}

	const appSlug = readEnv(`BITRISE_${prefix}_APP_SLUG`);

	if (!appSlug.trim()) {
		throw new Error(
			`BITRISE_${prefix}_APP_SLUG must be provided to locate the ${platform} Bitrise project.`,
		);
	}

	const artifactPattern =
		readEnv(`BITRISE_${prefix}_ARTIFACT_PATTERN`, '') || null;
	const apiBase =
		readEnv('BITRISE_API_BASE', DEFAULT_API_BASE) || DEFAULT_API_BASE;

	return Object.freeze({
		apiBase,
		apiToken: apiToken.trim(),
		appSlug: appSlug.trim(),
		artifactPattern,
	});
}
