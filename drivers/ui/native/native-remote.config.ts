import type { DevicePlatform } from '#support/config/runtime.config';
import { freeze } from '../../../utils/object.utils';
import type { AppiumCapabilities, AppiumServerConfig } from './appium.config';

type NativeRemoteProviderName = 'browserstack';

type NativeRemoteProviderConfig = {
	capabilities: Partial<AppiumCapabilities>;
	name: NativeRemoteProviderName;
	server: AppiumServerConfig;
};

type NativeRemoteProvider = {
	build: (platform: DevicePlatform) => NativeRemoteProviderConfig;
	name: NativeRemoteProviderName;
};

const BROWSERSTACK_DEFAULT_HOST = 'hub.browserstack.com';
const BROWSERSTACK_DEFAULT_PATH = '/wd/hub';
const HTTPS_DEFAULT_PORT = 443;
const MAX_PORT = 65535;
const PROVIDER_ENV_KEYS = [
	'NATIVE_REMOTE_PROVIDER',
	'APPIUM_REMOTE_PROVIDER',
	'NATIVE_DEVICE_PROVIDER',
] as const;

function readEnv(keys: readonly string[]): string | undefined {
	for (const key of keys) {
		const value = process.env[key];

		if (typeof value !== 'string') continue;

		const trimmed = value.trim();

		if (trimmed.length > 0) return trimmed;
	}

	return undefined;
}

function readBooleanEnv(keys: readonly string[]): boolean | undefined {
	const value = readEnv(keys);

	if (!value) return undefined;

	switch (value.toLowerCase()) {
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

function normalizeProviderName(
	value: string | undefined,
): NativeRemoteProviderName | undefined {
	if (!value) return undefined;

	const normalized = value.toLowerCase();

	if (normalized === 'local' || normalized === 'none') return undefined;
	if (normalized === 'browserstack') return normalized;

	throw new Error(
		`Native remote provider '${value}' is not supported. Supported providers: browserstack.`,
	);
}

function selectedProviderName(): NativeRemoteProviderName | undefined {
	return normalizeProviderName(readEnv(PROVIDER_ENV_KEYS));
}

function browserStackAppEnvKeys(platform: DevicePlatform): readonly string[] {
	switch (platform) {
		case 'Android':
			return [
				'BROWSERSTACK_ANDROID_APP_ID',
				'BROWSERSTACK_ANDROID_APP_URL',
				'BROWSERSTACK_ANDROID_APP',
				'NATIVE_REMOTE_ANDROID_APP',
				'NATIVE_REMOTE_APP',
				'BROWSERSTACK_APP_ID',
				'BROWSERSTACK_APP_URL',
				'BROWSERSTACK_APP',
				'APPIUM_APP',
			];
		case 'iOS':
			return [
				'BROWSERSTACK_IOS_APP_ID',
				'BROWSERSTACK_IOS_APP_URL',
				'BROWSERSTACK_IOS_APP',
				'NATIVE_REMOTE_IOS_APP',
				'NATIVE_REMOTE_APP',
				'BROWSERSTACK_APP_ID',
				'BROWSERSTACK_APP_URL',
				'BROWSERSTACK_APP',
				'APPIUM_APP',
			];
		default:
			return ['APPIUM_APP'];
	}
}

function browserStackSessionName(platform: DevicePlatform): string {
	const explicit = readEnv(['BROWSERSTACK_SESSION_NAME']);

	if (explicit) return explicit;

	const tags = readEnv(['TAGS']);

	return tags ? `${platform} ${tags}` : `${platform} native nightly`;
}

function browserStackBuildName(): string {
	const explicit = readEnv(['BROWSERSTACK_BUILD_NAME']);

	if (explicit) return explicit;

	const runNumber = readEnv(['GITHUB_RUN_NUMBER']);

	return runNumber ? `native-nightly-${runNumber}` : 'native-nightly';
}

function browserStackPort(): number {
	const explicit = readEnv(['BROWSERSTACK_PORT']);

	if (!explicit) return HTTPS_DEFAULT_PORT;

	const port = Number(explicit);

	if (!Number.isInteger(port) || port <= 0 || port > MAX_PORT) {
		return HTTPS_DEFAULT_PORT;
	}

	return port;
}

function browserStackOptions(
	platform: DevicePlatform,
): Record<string, unknown> {
	const options: Record<string, unknown> = {
		buildName: browserStackBuildName(),
		projectName:
			readEnv(['BROWSERSTACK_PROJECT_NAME']) ?? 'Client QA Automation',
		sessionName: browserStackSessionName(platform),
	};

	const appiumVersion = readEnv(['BROWSERSTACK_APPIUM_VERSION']);
	const debug = readBooleanEnv(['BROWSERSTACK_DEBUG']);
	const networkLogs = readBooleanEnv(['BROWSERSTACK_NETWORK_LOGS']);

	if (appiumVersion) options.appiumVersion = appiumVersion;
	if (debug !== undefined) options.debug = debug;
	if (networkLogs !== undefined) options.networkLogs = networkLogs;

	return options;
}

function createBrowserStackConfig(
	platform: DevicePlatform,
): NativeRemoteProviderConfig {
	const user = readEnv(['BROWSERSTACK_USERNAME', 'BROWSERSTACK_USER']);
	const key = readEnv(['BROWSERSTACK_ACCESS_KEY', 'BROWSERSTACK_KEY']);
	const app = readEnv(browserStackAppEnvKeys(platform));

	if (!user) {
		throw new Error(
			// biome-ignore lint/security/noSecrets: BrowserStack env var name in an error, not a secret.
			'BROWSERSTACK_USERNAME must be set when NATIVE_REMOTE_PROVIDER=browserstack.',
		);
	}

	if (!key) {
		throw new Error(
			// biome-ignore lint/security/noSecrets: BrowserStack env var name in an error, not a secret.
			'BROWSERSTACK_ACCESS_KEY must be set when NATIVE_REMOTE_PROVIDER=browserstack.',
		);
	}

	if (!app) {
		throw new Error(
			`A BrowserStack app ref must be set for ${platform}. Provide APPIUM_APP or the platform-specific BROWSERSTACK_*_APP_ID secret.`,
		);
	}

	const capabilities: Partial<AppiumCapabilities> = {
		'appium:app': app,
		// cspell:ignore bstack
		'bstack:options': browserStackOptions(platform),
	};

	const deviceName = readEnv([
		`BROWSERSTACK_${platform === 'Android' ? 'ANDROID' : 'IOS'}_DEVICE`,
		'BROWSERSTACK_DEVICE',
	]);
	const platformVersion = readEnv([
		`BROWSERSTACK_${platform === 'Android' ? 'ANDROID' : 'IOS'}_OS_VERSION`,
		'BROWSERSTACK_OS_VERSION',
	]);

	if (deviceName) capabilities['appium:deviceName'] = deviceName;
	if (platformVersion) capabilities['appium:platformVersion'] = platformVersion;

	return {
		capabilities,
		name: 'browserstack',
		server: {
			hostname: readEnv(['BROWSERSTACK_HOSTNAME']) ?? BROWSERSTACK_DEFAULT_HOST,
			key,
			path: readEnv(['BROWSERSTACK_PATH']) ?? BROWSERSTACK_DEFAULT_PATH,
			port: browserStackPort(),
			protocol: 'https',
			user,
		},
	};
}

const NATIVE_REMOTE_PROVIDERS: ReadonlyMap<
	NativeRemoteProviderName,
	NativeRemoteProvider
> = new Map([
	['browserstack', { build: createBrowserStackConfig, name: 'browserstack' }],
]);

export function getNativeRemoteProviderName():
	| NativeRemoteProviderName
	| undefined {
	return selectedProviderName();
}

export function getNativeRemoteExecutionConfig(
	platform: DevicePlatform,
): Readonly<NativeRemoteProviderConfig> | undefined {
	const providerName = selectedProviderName();

	if (!providerName) return undefined;

	const provider = NATIVE_REMOTE_PROVIDERS.get(providerName);

	if (!provider) {
		throw new Error(
			`Native remote provider '${providerName}' is not registered.`,
		);
	}

	return freeze(provider.build(platform));
}
