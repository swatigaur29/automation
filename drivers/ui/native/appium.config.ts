import { execFile } from 'node:child_process';
import { constants } from 'node:fs';
import { access, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import type { DevicePlatform } from '#support/config/runtime.config';
import { freeze, isRecord } from '../../../utils/object.utils';
import { execAdb } from './android.emulator';
import { findBootedSimulator } from './ios.emulator';
import { getNativeRemoteExecutionConfig } from './native-remote.config';

const execFileAsync = promisify(execFile);

const DEFAULT_PORT = 4723;
const HTTPS_DEFAULT_PORT = 443;

export type AppiumCapabilities = Record<string, unknown> & {
	platformName: DevicePlatform;
};

export type AppiumLogLevel =
	| 'trace'
	| 'debug'
	| 'info'
	| 'warn'
	| 'error'
	| 'silent';

const LOG_LEVELS: ReadonlyArray<AppiumLogLevel> = Object.freeze([
	'trace',
	'debug',
	'info',
	'warn',
	'error',
	'silent',
]);

export type AppiumServerConfig = {
	hostname: string;
	path: string;
	port: number;
	protocol?: 'http' | 'https';
	user?: string;
	key?: string;
};

function appiumKey(name: string): string {
	return `appium:${name}`;
}

const CAPABILITY_KEYS = Object.freeze({
	app: appiumKey('app'),
	appActivity: appiumKey('appActivity'),
	appPackage: appiumKey('appPackage'),
	appWaitActivity: appiumKey('appWaitActivity'),
	appWaitPackage: appiumKey('appWaitPackage'),
	avd: appiumKey('avd'),
	avdArgs: appiumKey('avdArgs'),
	bundleId: appiumKey('bundleId'),
	deviceName: appiumKey('deviceName'),
	platformVersion: appiumKey('platformVersion'),
	skipDeviceInitialization: appiumKey('skipDeviceInitialization'),
	udid: appiumKey('udid'),
});

const REMOTE_LOCAL_ONLY_CAPABILITY_KEYS = Object.freeze([
	CAPABILITY_KEYS.avd,
	CAPABILITY_KEYS.avdArgs,
	CAPABILITY_KEYS.skipDeviceInitialization,
	CAPABILITY_KEYS.udid,
]);

function normalizeNonEmptyString(value: unknown): string | null {
	if (typeof value !== 'string') return null;

	const normalized = value.trim();

	return normalized.length > 0 ? normalized : null;
}

type ArtifactMetadata = {
	app_info?: Record<string, unknown> | null;
	bundleIdentifier?: unknown;
	bundleId?: unknown;
	bundle_identifier?: unknown;
	CFBundleIdentifier?: unknown;
};

function extractBundleIdFromRecord(
	record: Record<string, unknown>,
): string | null {
	const candidateKeys = [
		'bundleIdentifier',
		'bundleId',
		'bundle_identifier',
		'CFBundleIdentifier',
	];

	for (const key of candidateKeys) {
		if (!(key in record)) continue;

		const value = normalizeNonEmptyString(record[key]);

		if (value) return value;
	}

	return null;
}

function extractBundleIdFromMetadata(
	metadata: ArtifactMetadata,
): string | null {
	const direct = extractBundleIdFromRecord(metadata);

	if (direct) return direct;
	if (!isRecord(metadata.app_info)) return null;

	return extractBundleIdFromRecord(metadata.app_info);
}

async function resolveBundleIdFromMetadata(
	appPath: string,
): Promise<string | null> {
	if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(appPath)) return null;

	const metadataPath = `${resolve(appPath)}.metadata.json`;

	try {
		const file = await readFile(metadataPath, 'utf8');
		const parsed: ArtifactMetadata = JSON.parse(file);

		return extractBundleIdFromMetadata(parsed);
	} catch {
		return null;
	}
}

async function populateIosBundleIdFromMetadata(
	capabilities: AppiumCapabilities,
): Promise<void> {
	if (capabilities.platformName !== 'iOS') return;

	const hasBundleId = normalizeNonEmptyString(
		capabilities[CAPABILITY_KEYS.bundleId],
	);

	if (hasBundleId) return;

	const appPath = normalizeNonEmptyString(
		capabilities[CAPABILITY_KEYS.app] ?? capabilities.app,
	);

	if (!appPath) return;

	const bundleId = await resolveBundleIdFromMetadata(appPath);

	if (bundleId) {
		capabilities[CAPABILITY_KEYS.bundleId] = bundleId;
	}
}

function withLeadingSlash(value: string): string {
	return value.startsWith('/') ? value : `/${value}`;
}

function defaultCapabilitiesFilename(platform: DevicePlatform): string {
	switch (platform) {
		case 'Android':
			return 'android.settings.json';
		case 'iOS':
			return 'ios.settings.json';
		default:
			throw new Error(
				`Appium capabilities are not defined for platform '${platform}'.`,
			);
	}
}

async function fileExists(path: string): Promise<boolean> {
	try {
		await access(path, constants.R_OK);

		return true;
	} catch {
		return false;
	}
}

function resolveCapabilitiesPath(platform: DevicePlatform): string {
	return resolve(
		process.cwd(),
		process.env.APPIUM_CAPABILITIES_PATH ??
			resolve(
				'drivers',
				'ui',
				'native',
				'capabilities',
				defaultCapabilitiesFilename(platform),
			),
	);
}

function parseBooleanEnv(value: string | undefined): boolean | undefined {
	if (!value) return undefined;

	const normalized = value.trim().toLowerCase();

	switch (normalized) {
		case '1':
		case 'on':
		case 'true':
		case 'yes':
			return true;

		case '0':
		case 'false':
		case 'no':
		case 'off':
			return false;
	}

	return undefined;
}

function shouldSkipAndroidDetection(): boolean {
	return Boolean(process.env.APPIUM_AVD || process.env.APPIUM_UDID);
}

async function listRunningAndroidDevices(): Promise<string[]> {
	try {
		const result = await execAdb(['devices', '-l']);

		if (!result) return [];

		return result.stdout
			.split(/\r?\n/)
			.slice(1)
			.map((line) => line.trim())
			.filter(Boolean);
	} catch {
		return [];
	}
}

function parseAdbDeviceLine(
	line: string,
): { serial: string; state: string } | null {
	const [serial, state] = line.split(/\s+/);

	if (!serial) return null;
	if (!state) return null;

	return { serial, state };
}

function isEmulatorSerial(serial: string): boolean {
	return serial.startsWith('emulator-');
}

function extractAvdName(output: string): string | undefined {
	const lines = output
		.split(/\r?\n/)
		.map((value) => value.trim())
		.filter(Boolean);

	const nonOkLine = lines.find((value) => value.toUpperCase() !== 'OK');

	return nonOkLine ?? lines.at(-1) ?? undefined;
}

async function buildEmulatorCapabilities(
	serial: string,
): Promise<Partial<AppiumCapabilities>> {
	try {
		const nameResult = await execAdb(['-s', serial, 'emu', 'avd', 'name']);
		const avdName = extractAvdName(nameResult?.stdout ?? '');

		if (avdName) {
			return {
				'appium:deviceName': avdName,
				'appium:udid': serial,
			};
		}
	} catch {
		// Ignore and fall back to udid-based detection.
	}

	return { 'appium:udid': serial };
}

async function detectRunningAndroidTarget(): Promise<
	Partial<AppiumCapabilities>
> {
	if (shouldSkipAndroidDetection()) return {};

	const devices = await listRunningAndroidDevices();

	for (const device of devices) {
		const parsed = parseAdbDeviceLine(device);

		if (parsed?.state !== 'device') continue;

		if (!isEmulatorSerial(parsed.serial)) {
			return { 'appium:udid': parsed.serial };
		}

		return await buildEmulatorCapabilities(parsed.serial);
	}

	return {};
}

async function detectRunningIosTarget(): Promise<Partial<AppiumCapabilities>> {
	if (process.platform !== 'darwin') return {};
	if (process.env.APPIUM_UDID) return {};

	const booted = await findBootedSimulator();

	if (!booted) return {};

	return {
		'appium:deviceName': booted.name,
		'appium:udid': booted.udid,
	};
}

type SimctlRuntime = {
	identifier?: string;
	isAvailable?: boolean;
	name?: string;
	platform?: string;
	version?: string;
};

function isIosRuntime(runtime: SimctlRuntime): boolean {
	if (!runtime) return false;
	if (runtime.platform?.toLowerCase() === 'ios') return true;
	if (runtime.identifier?.toLowerCase().includes('ios')) return true;

	return false;
}

async function listAvailableIosRuntimeVersions(): Promise<string[]> {
	if (process.platform !== 'darwin') return [];

	let stdout: string;

	try {
		({ stdout } = await execFileAsync('xcrun', [
			'simctl',
			'list',
			'runtimes',
			'--json',
		]));
	} catch (error) {
		console.warn('Failed to enumerate iOS runtimes via simctl', error);

		return [];
	}

	let runtimes: SimctlRuntime[];

	try {
		const parsed: { runtimes?: SimctlRuntime[] } = JSON.parse(stdout);
		runtimes = parsed.runtimes ?? [];
	} catch (error) {
		console.warn('Failed to parse simctl runtimes output', error);

		return [];
	}

	return runtimes.flatMap((runtime) => {
		if (!runtime?.version) return [];
		if (!runtime.isAvailable) return [];
		if (!isIosRuntime(runtime)) return [];

		return [runtime.version];
	});
}

function compareVersions(a: string, b: string): number {
	const partsA = a.split('.').map(Number);
	const partsB = b.split('.').map(Number);
	const length = Math.max(partsA.length, partsB.length);

	for (let index = 0; index < length; index += 1) {
		const valueA = partsA[index] ?? 0;
		const valueB = partsB[index] ?? 0;

		if (valueA === valueB) continue;

		return valueA - valueB;
	}

	return 0;
}

async function normalizeIosPlatformVersion(
	requestedVersion: string,
): Promise<string | undefined> {
	if (!requestedVersion) return undefined;

	const availableVersions = await listAvailableIosRuntimeVersions();

	if (availableVersions.length === 0) return undefined;

	if (availableVersions.includes(requestedVersion)) {
		return requestedVersion;
	}

	const major = requestedVersion.split('.', 1)[0];

	if (!major) return undefined;

	const candidates = availableVersions.filter(
		(version) => version.split('.', 1)[0] === major,
	);

	if (candidates.length === 0) return undefined;

	return candidates.sort(compareVersions).at(-1);
}

async function applyIosPlatformVersionNormalization(
	capabilities: AppiumCapabilities,
): Promise<void> {
	const value = capabilities[CAPABILITY_KEYS.platformVersion];

	if (typeof value !== 'string') return;

	const normalized = await normalizeIosPlatformVersion(value);

	if (normalized) {
		capabilities[CAPABILITY_KEYS.platformVersion] = normalized;
	}
}

async function detectPlatformOverrides(
	platform: DevicePlatform,
): Promise<Partial<AppiumCapabilities>> {
	switch (platform) {
		case 'Android':
			return await detectRunningAndroidTarget();
		case 'iOS':
			return await detectRunningIosTarget();
		default:
			return {};
	}
}

function assignCapabilityOverride(
	overrides: Partial<AppiumCapabilities>,
	envVar: string,
	capabilityKey: string,
): void {
	const value = process.env[envVar];

	if (!value) return;

	overrides[capabilityKey] = value;
}

function applySimpleCapabilityOverrides(
	overrides: Partial<AppiumCapabilities>,
): void {
	const overrideEntries: [string, string][] = [
		['APPIUM_DEVICE_NAME', CAPABILITY_KEYS.deviceName],
		['APPIUM_PLATFORM_VERSION', CAPABILITY_KEYS.platformVersion],
		['APPIUM_BUNDLE_ID', CAPABILITY_KEYS.bundleId],
		['APPIUM_APP', CAPABILITY_KEYS.app],
		['APPIUM_APP_PACKAGE', CAPABILITY_KEYS.appPackage],
		['APPIUM_APP_ACTIVITY', CAPABILITY_KEYS.appActivity],
		['APPIUM_APP_WAIT_ACTIVITY', CAPABILITY_KEYS.appWaitActivity],
		['APPIUM_APP_WAIT_PACKAGE', CAPABILITY_KEYS.appWaitPackage],
		['APPIUM_AVD', CAPABILITY_KEYS.avd],
		['APPIUM_AVD_ARGS', CAPABILITY_KEYS.avdArgs],
		['APPIUM_UDID', CAPABILITY_KEYS.udid],
	];

	for (const [key, value] of overrideEntries) {
		assignCapabilityOverride(overrides, key, value);
	}
}

function collectCapabilityOverrides(): Partial<AppiumCapabilities> {
	const overrides: Partial<AppiumCapabilities> = {};

	applySimpleCapabilityOverrides(overrides);

	const skipDeviceInit = parseBooleanEnv(process.env.APPIUM_SKIP_DEVICE_INIT);

	if (skipDeviceInit !== undefined) {
		overrides[CAPABILITY_KEYS.skipDeviceInitialization] = skipDeviceInit;
	}

	const headless = parseBooleanEnv(process.env.HEADLESS);

	if (
		headless === true &&
		overrides['appium:avdArgs'] === undefined &&
		process.env.APPIUM_AVD_ARGS === undefined
	) {
		overrides['appium:avdArgs'] = '-no-window -no-audio';
	}

	return overrides;
}

export type ManagedDeviceConfig =
	| { platform: 'Android'; avd: string }
	| { platform: 'iOS'; deviceName?: string };

function resolveManagedDevice(
	platform: DevicePlatform,
	capabilities: AppiumCapabilities,
): Readonly<ManagedDeviceConfig> | undefined {
	if (capabilities['appium:udid']) return undefined;

	switch (platform) {
		case 'Android':
			if (typeof capabilities['appium:avd'] !== 'string') break;

			return Object.freeze({
				avd: capabilities['appium:avd'],
				platform: 'Android',
			});

		case 'iOS':
			if (typeof capabilities['appium:deviceName'] !== 'string') break;

			return Object.freeze({
				deviceName: capabilities['appium:deviceName'],
				platform: 'iOS',
			});
	}

	return undefined;
}

export type LoadedAppiumConfig = {
	capabilities: AppiumCapabilities;
	managedDevice?: ManagedDeviceConfig;
};

async function readAppiumCapabilities(
	platform: DevicePlatform,
): Promise<AppiumCapabilities> {
	const capabilitiesPath = resolveCapabilitiesPath(platform);

	if (!(await fileExists(capabilitiesPath))) {
		throw new Error(
			`Could not locate Appium capabilities at '${capabilitiesPath}'. ` +
				'Provide APPIUM_CAPABILITIES_PATH or add a capabilities JSON file.',
		);
	}

	const file = await readFile(capabilitiesPath, 'utf8');

	try {
		return JSON.parse(file) as AppiumCapabilities;
	} catch (error) {
		throw new Error(
			`Failed to parse Appium capabilities JSON at '${capabilitiesPath}': ${error instanceof Error ? error.message : String(error)}`,
		);
	}
}

async function createAppiumCapabilities(platform: DevicePlatform): Promise<{
	capabilities: AppiumCapabilities;
	remoteExecution: ReturnType<typeof getNativeRemoteExecutionConfig>;
}> {
	const parsed = await readAppiumCapabilities(platform);
	const remoteExecution = getNativeRemoteExecutionConfig(platform);
	const detectionOverrides = remoteExecution
		? {}
		: await detectPlatformOverrides(platform);

	const capabilities: AppiumCapabilities = {
		...parsed,
		...detectionOverrides,
		...collectCapabilityOverrides(),
		...(remoteExecution?.capabilities ?? {}),
	};

	if (remoteExecution) {
		for (const key of REMOTE_LOCAL_ONLY_CAPABILITY_KEYS)
			delete capabilities[key];
	}

	return { capabilities, remoteExecution };
}

export async function loadAppiumCapabilities(
	platform: DevicePlatform,
): Promise<Readonly<LoadedAppiumConfig>> {
	if (platform === 'Web') {
		throw new Error(
			"Appium sessions require 'PLATFORM' to be set to 'Android' or 'iOS'.",
		);
	}

	const { capabilities, remoteExecution } =
		await createAppiumCapabilities(platform);

	if (platform === 'iOS') {
		await populateIosBundleIdFromMetadata(capabilities);
		await applyIosPlatformVersionNormalization(capabilities);
	}

	if (capabilities.platformName !== platform) {
		throw new Error(
			`Appium capabilities platformName '${capabilities.platformName}' does not match PLATFORM '${platform}'.`,
		);
	}

	if (capabilities['appium:udid']) {
		delete capabilities['appium:avd'];
		delete capabilities['appium:avdArgs'];
	}

	return freeze({
		capabilities,
		managedDevice: remoteExecution
			? undefined
			: resolveManagedDevice(platform, capabilities),
	});
}

export function getAppiumServerConfig(
	platform: DevicePlatform,
): Readonly<AppiumServerConfig> {
	const url = process.env.APPIUM_SERVER_URL;

	if (url) {
		const parsed = new URL(url);
		const protocol = parsed.protocol === 'https:' ? 'https' : 'http';
		const defaultPort =
			protocol === 'https' ? HTTPS_DEFAULT_PORT : DEFAULT_PORT;

		return Object.freeze({
			hostname: parsed.hostname,
			key: parsed.password || undefined,
			path: withLeadingSlash(parsed.pathname || '/'),
			port: Number(parsed.port || defaultPort),
			protocol,
			user: parsed.username || undefined,
		});
	}

	const remoteExecution = getNativeRemoteExecutionConfig(platform);

	if (remoteExecution) return freeze(remoteExecution.server);

	const hostname = process.env.APPIUM_HOST ?? '127.0.0.1';
	const port = Number(process.env.APPIUM_PORT ?? DEFAULT_PORT);
	const path = withLeadingSlash(process.env.APPIUM_PATH ?? '/');

	return Object.freeze({
		hostname,
		key: process.env.APPIUM_PASSWORD,
		path,
		port,
		user: process.env.APPIUM_USERNAME,
	});
}

export function getAppiumLogLevel(): Readonly<AppiumLogLevel> {
	const candidate = process.env.APPIUM_LOG_LEVEL;

	if (!candidate) return 'info';
	if (!(LOG_LEVELS as string[]).includes(candidate)) return 'info';

	return candidate as AppiumLogLevel;
}
