#!/usr/bin/env node

import { execFile, spawn, spawnSync } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

/**
 * @typedef {Object} AndroidOptions
 * @property {string} image
 * @property {string} abi
 * @property {string} sdkmanager
 */

/**
 * @typedef {Object} ParsedArgs
 * @property {string} ios
 * @property {string} android
 * @property {string} androidImage
 * @property {string} androidAbi
 * @property {string} sdkmanager
 */

const DEFAULT_IOS_VERSIONS = process.env.IOS_SIM_RUNTIME_VERSIONS ?? '17,18,26';
const DEFAULT_ANDROID_APIS = process.env.ANDROID_EMULATOR_APIS ?? '34';
const DEFAULT_ANDROID_IMAGE =
	process.env.ANDROID_SYSTEM_IMAGE_FLAVOR ?? 'google_apis';
const DEFAULT_ANDROID_ABI = process.env.ANDROID_SYSTEM_IMAGE_ABI ?? 'x86_64';
const DEFAULT_SDKMANAGER = process.env.ANDROID_SDKMANAGER ?? 'sdkmanager';
const AUTO_ACCEPT_PROMPT_INTERVAL_MS = 500;

function printUsage() {
	console.log(`Usage: bin/setup-mobile-runtimes.js [options]

Ensures the requested Android and iOS runtimes are installed locally.

Options:
  --ios "<versions>"       Comma separated list of iOS major/patch versions to install (default: env IOS_SIM_RUNTIME_VERSIONS or "17,18,26")
  --android "<apis>"       Comma separated list of Android API levels to install (default: env ANDROID_EMULATOR_APIS or "34")
  --android-image <type>   Android system image type (default: env ANDROID_SYSTEM_IMAGE_FLAVOR or "google_apis")
  --android-abi <abi>      Android system image ABI (default: env ANDROID_SYSTEM_IMAGE_ABI or "x86_64")
  --help                   Show this help message.

Environment:
  IOS_SIM_RUNTIME_VERSIONS       Overrides the default iOS runtime list.
  ANDROID_EMULATOR_APIS          Overrides the default Android API list.
  ANDROID_SYSTEM_IMAGE_FLAVOR    Overrides the system image channel (e.g. google_apis_playstore).
  ANDROID_SYSTEM_IMAGE_ABI       Overrides the system image ABI (e.g. arm64-v8a).
  ANDROID_SDKMANAGER             Path to sdkmanager binary.
`);
}

/**
 * @param {string} message
 * @returns {void}
 */
function writeInfo(message) {
	console.log(`ℹ️  ${message}`);
}

/**
 * @param {string} message
 * @returns {void}
 */
function writeWarning(message) {
	console.warn(`⚠️  ${message}`);
}

/**
 * @param {string} message
 * @returns {void}
 */
function writeError(message) {
	console.error(`❌ ${message}`);
}

/**
 * @param {string | null | undefined} value
 * @returns {string[]}
 */
function parseList(value) {
	if (!value) return [];

	return value.split(',').map(trimEntry).filter(Boolean);
}

/**
 * @param {string} entry
 * @returns {string}
 */
function trimEntry(entry) {
	return entry.trim();
}

/**
 * @param {string} command
 * @returns {boolean}
 */
function commandExists(command) {
	const result = spawnSync('which', [command], { stdio: 'ignore' });

	return result.status === 0;
}

/**
 * @param {string} version
 * @param {string} target
 * @returns {boolean}
 */
function normalizeVersionMatch(version, target) {
	if (!version) return false;
	if (version === target) return true;
	if (version.startsWith(`${target}.`)) return true;

	const [major] = version.split('.');

	return major === target;
}

/**
 * @param {string} version
 * @returns {Promise<boolean>}
 */
async function iosRuntimeInstalled(version) {
	const trimmed = version.trim();

	if (!trimmed) return true;
	if (process.platform !== 'darwin') return false;
	if (!commandExists('xcrun')) return false;

	try {
		const { stdout } = await execFileAsync('xcrun', [
			'simctl',
			'list',
			'runtimes',
			'--json',
		]);

		/** @type {{ runtimes?: Array<Record<string, unknown>> }} */
		const parsed = JSON.parse(stdout ?? '{}');
		const runtimes = Array.isArray(parsed?.runtimes) ? parsed.runtimes : [];

		return runtimes.some((runtime) => {
			if (!runtime) return false;

			/** @type {{ version?: string; identifier?: string; name?: string }} */
			const candidate = runtime;
			const runtimeVersion = String(candidate.version ?? '').trim();
			const runtimeIdentifier = String(candidate.identifier ?? '').trim();
			const runtimeName = String(candidate.name ?? '').trim();
			const normalizedTarget = trimmed.replace(/\s+/g, '');

			if (normalizeVersionMatch(runtimeVersion, trimmed)) return true;

			if (
				normalizedTarget &&
				runtimeIdentifier.endsWith(
					`iOS-${normalizedTarget.replace(/\./g, '-')}`,
				)
			) {
				return true;
			}

			return runtimeName.includes(`iOS ${trimmed}`);
		});
	} catch {
		return false;
	}
}

/**
 * @param {string} command
 * @param {string[]} args
 * @param {import('node:child_process').SpawnOptions} [options]
 * @returns {Promise<void>}
 */
async function runCommand(command, args, options = {}) {
	return await new Promise((resolve, reject) => {
		const child = spawn(command, args, {
			stdio: 'inherit',
			...options,
		});

		child.once('error', (spawnError) => {
			reject(spawnError);
		});

		child.once('close', (code) => {
			if (code === 0) {
				resolve(undefined);

				return;
			}

			reject(new Error(`${command} exited with status ${code ?? 'unknown'}`));
		});
	});
}

/**
 * @param {string} command
 * @param {string[]} args
 * @param {import('node:child_process').SpawnOptions} [options]
 * @returns {Promise<void>}
 */
async function runWithAutoYes(command, args, options = {}) {
	return await new Promise((resolve, reject) => {
		const child = spawn(command, args, {
			stdio: ['pipe', 'inherit', 'inherit'],
			...options,
		});

		const interval = setInterval(() => {
			try {
				child.stdin?.write('y\n');
			} catch {
				clearInterval(interval);
			}
		}, AUTO_ACCEPT_PROMPT_INTERVAL_MS);

		child.once('error', (spawnError) => {
			clearInterval(interval);
			reject(spawnError);
		});

		child.once('close', (code) => {
			clearInterval(interval);

			if (code === 0) {
				resolve(undefined);
				return;
			}

			reject(new Error(`${command} exited with status ${code ?? 'unknown'}`));
		});
	});
}

/**
 * @param {string} version
 * @returns {Promise<void>}
 */
async function installIosRuntime(version) {
	const trimmed = version.trim();

	if (!trimmed) return;

	if (process.platform !== 'darwin') {
		writeInfo(`Skipping iOS ${trimmed} runtime install on non-macOS host.`);

		return;
	}

	if (await iosRuntimeInstalled(trimmed)) {
		writeInfo(`iOS runtime ${trimmed} already installed.`);

		return;
	}

	const installers = [
		tryInstallWithXcodes,
		tryInstallWithXcversion,
		tryInstallWithXcodebuild,
	];

	for (const installer of installers) {
		const installed = await installer(trimmed);

		if (installed && (await iosRuntimeInstalled(trimmed))) return;
	}

	writeWarning(
		`Unable to install iOS runtime ${trimmed} automatically. Open Xcode → Settings → Components to download it manually.`,
	);
}

/**
 * @param {string[]} versions
 * @returns {Promise<void>}
 */
async function ensureIosRuntimes(versions) {
	for (const version of versions) {
		try {
			await installIosRuntime(version);
		} catch (installError) {
			writeWarning(
				`Continuing after iOS runtime ${version} install failure (${installError instanceof Error ? installError.message : installError}).`,
			);
		}
	}
}

/**
 * @param {string} version
 * @returns {Promise<boolean>}
 */
async function tryInstallWithXcodes(version) {
	if (!commandExists('xcodes')) return false;

	writeInfo(`Installing iOS runtime ${version} via xcodes...`);

	try {
		await runCommand('xcodes', ['runtimes', 'install', `iOS ${version}`]);

		return true;
	} catch (installError) {
		writeWarning(
			`xcodes could not install iOS ${version} (${installError instanceof Error ? installError.message : installError}).`,
		);

		writeWarning('You may need to authenticate first using `xcodes signin`.');

		return false;
	}
}

/**
 * @param {string} version
 * @returns {Promise<boolean>}
 */
async function tryInstallWithXcversion(version) {
	if (!commandExists('xcversion')) return false;

	writeInfo(`Installing iOS runtime ${version} via xcversion...`);

	try {
		await runCommand('xcversion', ['simulators', `--install=iOS ${version}`]);

		return true;
	} catch (installError) {
		writeWarning(
			`xcversion failed to install iOS ${version} (${installError instanceof Error ? installError.message : installError}).`,
		);

		writeWarning(
			'Ensure `xcversion select` points to the desired Xcode installation.',
		);

		return false;
	}
}

/**
 * @param {string} version
 * @returns {Promise<boolean>}
 */
async function tryInstallWithXcodebuild(version) {
	if (!commandExists('xcodebuild')) return false;

	writeInfo(
		`Attempting to download iOS runtime ${version} via the currently selected Xcode...`,
	);
	try {
		await runCommand('xcodebuild', ['-downloadPlatform', 'iOS']);

		return true;
	} catch (installError) {
		writeWarning(
			`xcodebuild could not download an iOS runtime automatically (${installError instanceof Error ? installError.message : installError}).`,
		);

		return false;
	}
}

let androidLicensesAccepted = false;

/**
 * @param {string} sdkmanager
 * @returns {Promise<void>}
 */
async function acceptAndroidLicenses(sdkmanager) {
	if (androidLicensesAccepted === true) return;
	if (!commandExists(sdkmanager)) return;

	try {
		await runWithAutoYes(sdkmanager, ['--licenses']);
		androidLicensesAccepted = true;
	} catch (licenseError) {
		writeWarning(
			`Could not auto-accept Android SDK licenses (${licenseError instanceof Error ? licenseError.message : licenseError}).`,
		);

		writeWarning(`Run '${sdkmanager} --licenses' manually to finish setup.`);
	}
}

/**
 * @param {string} api
 * @param {AndroidOptions} options
 * @returns {Promise<void>}
 */
async function installAndroidRuntime(api, options) {
	const trimmed = api.trim();

	if (!trimmed) return;

	if (!commandExists(options.sdkmanager)) {
		writeWarning(
			`sdkmanager not available; skipping Android API ${trimmed}. Install Android command-line tools and set ANDROID_SDKMANAGER if needed.`,
		);

		return;
	}

	await acceptAndroidLicenses(options.sdkmanager);

	const platform = `platforms;android-${trimmed}`;
	const systemImage = `system-images;android-${trimmed};${options.image};${options.abi}`;

	writeInfo(`Installing Android packages for API ${trimmed}...`);

	try {
		await runWithAutoYes(options.sdkmanager, [
			'--install',
			'platform-tools',
			platform,
			'emulator',
			systemImage,
		]);

		writeInfo(`Android API ${trimmed} runtime installed.`);
	} catch (installError) {
		writeWarning(
			`Failed to install Android API ${trimmed} packages via sdkmanager (${installError instanceof Error ? installError.message : installError}).`,
		);
	}
}

/**
 * @param {string[]} apis
 * @param {AndroidOptions} options
 * @returns {Promise<void>}
 */
async function ensureAndroidRuntimes(apis, options) {
	if (!apis.length) return;

	if (!process.env.ANDROID_HOME && !process.env.ANDROID_SDK_ROOT) {
		writeWarning(
			'ANDROID_HOME / ANDROID_SDK_ROOT are not set. sdkmanager may fail unless the SDK location is exported.',
		);
	}

	for (const api of apis) {
		try {
			await installAndroidRuntime(api, options);
		} catch (installError) {
			writeWarning(
				`Continuing after Android API ${api} install failure (${installError instanceof Error ? installError.message : installError}).`,
			);
		}
	}
}

/**
 * @type {Record<string, (state: ParsedArgs, value: string) => void>}
 */
const FLAG_SETTERS = {
	'--android': (state, value) => {
		state.android = value;
	},
	'--android-abi': (state, value) => {
		state.androidAbi = value;
	},
	'--android-image': (state, value) => {
		state.androidImage = value;
	},
	'--ios': /** @param {ParsedArgs} state @param {string} value */ (
		state,
		value,
	) => {
		state.ios = value;
	},
	'--sdkmanager': (state, value) => {
		state.sdkmanager = value;
	},
};

/**
 * @param {string[]} argv
 * @returns {ParsedArgs}
 */
function parseArgs(argv) {
	const args = {
		android: DEFAULT_ANDROID_APIS,
		androidAbi: DEFAULT_ANDROID_ABI,
		androidImage: DEFAULT_ANDROID_IMAGE,
		ios: DEFAULT_IOS_VERSIONS,
		sdkmanager: DEFAULT_SDKMANAGER,
	};

	const iterator = argv[Symbol.iterator]();

	for (const token of iterator) {
		if (!token) continue;

		if (token === '--help' || token === '-h') {
			printUsage();
			process.exit(0);
		}

		const setter = FLAG_SETTERS[token];

		if (setter) {
			const value = expectFlagValue(iterator, token);
			setter(args, value);

			continue;
		}

		throw new Error(`Unknown argument: ${token}`);
	}

	return args;
}

/**
 * @param {Iterator<string>} argvIterator
 * @param {string} flag
 * @returns {string}
 */
function expectFlagValue(argvIterator, flag) {
	const nextValue = argvIterator.next();

	if (nextValue.done || nextValue.value === undefined) {
		throw new Error(`${flag} expects a value`);
	}

	return nextValue.value;
}

/**
 * @param {string[]} values
 * @returns {string}
 */
function formatList(values) {
	return values.length ? values.join(', ') : '<none>';
}

async function runCli() {
	const parsed = parseArgs(process.argv.slice(2));

	await runIosSetup(parsed);
	await runAndroidSetup(parsed);

	writeInfo('Runtime setup complete.');
}

async function main() {
	try {
		await runCli();
	} catch (mainError) {
		if (mainError instanceof Error) {
			writeError(mainError.message);
		} else {
			writeError(String(mainError));
		}

		printUsage();
		process.exit(1);
	}
}

void main();

/**
 * @param {ParsedArgs} parsed
 * @returns {Promise<void>}
 */
async function runIosSetup(parsed) {
	const iosVersions = parseList(parsed.ios);

	writeInfo(`Requested iOS runtimes: ${formatList(iosVersions)}`);

	if (iosVersions.length === 0) {
		writeInfo('No iOS runtime versions requested; skipping.');
		return;
	}

	try {
		await ensureIosRuntimes(iosVersions);
		writeInfo('iOS runtime setup complete.');
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);

		throw new Error(`Failed to install iOS runtimes: ${message}`);
	}
}

/**
 * @param {ParsedArgs} parsed
 * @returns {Promise<void>}
 */
async function runAndroidSetup(parsed) {
	const androidApis = parseList(parsed.android);

	writeInfo(`Requested Android API levels: ${formatList(androidApis)}`);

	writeInfo(
		`Android system image flavor: ${parsed.androidImage}; ABI: ${parsed.androidAbi}`,
	);

	if (androidApis.length === 0) {
		writeInfo('No Android API levels requested; skipping.');
		return;
	}

	try {
		await ensureAndroidRuntimes(androidApis, {
			abi: parsed.androidAbi,
			image: parsed.androidImage,
			sdkmanager: parsed.sdkmanager,
		});

		writeInfo('Android runtime setup complete.');
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);

		throw new Error(`Failed to install Android runtimes: ${message}`);
	}
}
