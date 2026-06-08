#!/usr/bin/env node

/**
 * Downloads the the app native application binaries through the configured
 * artifact-host adapter (Bitrise for now) and emits shell exports for Appium.
 *
 * The helper is a no-op when PLATFORM is not Android/iOS or when APPIUM_APP is
 * already set. When Bitrise is the selected host, the existing environment
 * variables continue to apply (BITRISE_* plus optional NATIVE_VERSION /
 * MOBILE_VERSION).
 */

import { artifactHostManager } from '../drivers/artifacts/artifact-host.manager.js';

async function main() {
	if (process.env.APPIUM_APP) return;

	const platform = process.env.PLATFORM?.toLowerCase();

	if (!platform) return;
	if (platform !== 'android' && platform !== 'ios') return;

	const adapter = await artifactHostManager().get();
	const { artifact, build } = await adapter.resolveArtifact();

	const { artifactMeta, path } = await adapter.ensureArtifactDownloaded({
		artifact,
		build,
	});

	const binaryPath = await adapter.prepareBinaryForTarget({
		binaryPath: path,
	});

	const exports = adapter.buildEnvExports({ artifactMeta, binaryPath });
	const lines = [];

	for (const [key, value] of exports.entries()) {
		if (!value) continue;
		lines.push(`export ${key}=${shellEscape(value)}`);
	}

	process.stdout.write(lines.join('\n'));
}

main().catch((error) => {
	console.error(error instanceof Error ? error.message : String(error));
	process.exit(1);
});

/**
 * @param {string} value
 * @returns {string}
 */
function shellEscape(value) {
	if (value === '') return "''";

	if (/^[A-Za-z0-9_/.-]+$/.test(value)) {
		return value;
	}

	return `'${String(value).replace(/'/g, `'\\''`)}'`;
}
