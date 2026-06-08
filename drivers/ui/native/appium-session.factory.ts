import { remote } from 'webdriverio';
import type { DevicePlatform } from '#support/config/runtime.config';
import { isRecord } from '#utils/object.utils';
import type { AppiumDriver, AppiumElement } from './appium.adapter';
import {
	type AppiumCapabilities,
	getAppiumLogLevel,
	getAppiumServerConfig,
	loadAppiumCapabilities,
} from './appium.config';

type WebDriver = Awaited<ReturnType<typeof remote>>;
type WebDriverElement = Awaited<ReturnType<WebDriver['$']>>;

export type AppIdentifiers = {
	androidAppId: string | null;
	iosBundleId: string | null;
};

type DriverDependencies = {
	capabilities: AppiumCapabilities;
	identifiers: AppIdentifiers;
	webDriver: WebDriver;
};

type LaunchAttempt = () => Promise<void>;

const APP_ACTIVATION_DELAY_MS = 2_000;

type EnhancedDriver = WebDriver & {
	activateApp?: (appId: string) => Promise<void>;
	closeApp?: () => Promise<void>;
	/** Present on some Appium/WebdriverIO sessions (e.g. mobile). */
	hideKeyboard?: () => Promise<void>;
	launchApp?: () => Promise<void>;
	pressKeyCode?: (keyCode: number, metaState?: number) => Promise<void>;
	terminateApp?: (appId: string) => Promise<unknown>;
};

function isCapabilityContainer(
	value: unknown,
): value is { capabilities?: unknown } {
	if (!isRecord(value)) return false;

	return 'capabilities' in value;
}

function bindDriverCommand<TArgs extends unknown[], TResult>(
	driver: EnhancedDriver,
	command?: (...args: TArgs) => TResult,
): ((...args: TArgs) => TResult) | undefined {
	if (!command) return undefined;

	return (...args: TArgs) => command.call(driver, ...args);
}

function buildLaunchAttempts({
	capabilities,
	identifiers,
	webDriver,
}: DriverDependencies): LaunchAttempt[] {
	const { androidAppId, iosBundleId } = identifiers;
	const enhancedDriver: EnhancedDriver = webDriver;
	const attempts: LaunchAttempt[] = [];

	if (capabilities.platformName === 'Android') {
		if (androidAppId) {
			// Run first: pause (app was closed), then activate twice so app launches successfully
			attempts.push(async () => {
				await new Promise((resolve) =>
					setTimeout(resolve, APP_ACTIVATION_DELAY_MS),
				);
				await webDriver.execute('mobile: activateApp', {
					appId: androidAppId,
				});
				await new Promise((resolve) =>
					setTimeout(resolve, APP_ACTIVATION_DELAY_MS),
				);
				await webDriver.execute('mobile: activateApp', {
					appId: androidAppId,
				});
			});

			const activateApp = bindDriverCommand(
				enhancedDriver,
				enhancedDriver.activateApp,
			);
			if (activateApp) {
				attempts.push(() => activateApp(androidAppId));
			}
			attempts.push(async () => {
				await webDriver.execute('mobile: activateApp', {
					appId: androidAppId,
				});
			});
		}
	}

	if (capabilities.platformName === 'iOS') {
		if (iosBundleId) {
			attempts.push(async () => {
				await webDriver.execute('mobile: launchApp', {
					bundleId: iosBundleId,
				});
			});
		}
	}

	const launchApp = bindDriverCommand(enhancedDriver, enhancedDriver.launchApp);

	if (launchApp) {
		attempts.push(() => launchApp());
	}

	if (capabilities.platformName !== 'iOS') {
		attempts.push(async () => {
			await webDriver.execute('mobile: launchApp');
		});
	}

	return attempts;
}

async function runLaunchAttempts(attempts: LaunchAttempt[]): Promise<void> {
	let lastError: unknown;

	for (const attempt of attempts) {
		try {
			await attempt();

			return;
		} catch (error) {
			lastError = error;
		}
	}

	if (lastError instanceof Error) throw lastError;

	throw new Error('Failed to launch app via Appium.');
}

function normalizeIdentifier(value: unknown): string | null {
	if (value === null) return null;
	if (value === undefined) return null;

	return String(value);
}

function extractAppIdentifiers(
	capabilities: AppiumCapabilities,
): AppIdentifiers {
	const androidAppId =
		capabilities['appium:appPackage'] ?? capabilities.appPackage;
	const iosBundleId = capabilities['appium:bundleId'] ?? capabilities.bundleId;

	return {
		androidAppId: normalizeIdentifier(androidAppId),
		iosBundleId: normalizeIdentifier(iosBundleId),
	};
}

function createLaunchAppHandler({
	capabilities,
	identifiers,
	webDriver,
}: DriverDependencies): () => Promise<void> {
	return async function launchApp(): Promise<void> {
		const attempts = buildLaunchAttempts({
			capabilities,
			identifiers,
			webDriver,
		});

		await runLaunchAttempts(attempts);
	};
}

function wrapElement(element: WebDriverElement): AppiumElement {
	const wrapped: AppiumElement = {
		$(selector: string) {
			return wrapElement(element.$(selector));
		},
		click() {
			return element.click();
		},
		elementId: element.elementId,
		getAttribute(name: string) {
			return element.getAttribute(name);
		},
		getText() {
			return element.getText();
		},
		isDisplayed() {
			return element.isDisplayed();
		},
		isExisting() {
			return element.isExisting();
		},
		setValue(value: string) {
			return element.setValue(value);
		},
		waitForDisplayed(waitOptions?: { timeout?: number }) {
			return element.waitForDisplayed({ timeout: waitOptions?.timeout });
		},
	};

	if (typeof element.getLocation === 'function') {
		wrapped.getLocation = () => element.getLocation();
	}
	if (typeof element.getSize === 'function') {
		wrapped.getSize = () => element.getSize();
	}

	return wrapped;
}

function buildDriver(options: DriverDependencies): AppiumDriver {
	const { webDriver } = options;
	const enhancedDriver: EnhancedDriver = webDriver;

	return {
		$(selector: string): AppiumElement {
			return wrapElement(webDriver.$(selector));
		},
		closeApp: bindDriverCommand(enhancedDriver, enhancedDriver.closeApp),
		async deleteSession() {
			await webDriver.deleteSession();
		},
		execute(command: string, args?: Record<string, unknown>): Promise<unknown> {
			return webDriver.execute(command, args);
		},
		hideKeyboard: bindDriverCommand(
			enhancedDriver,
			enhancedDriver.hideKeyboard,
		),
		launchApp: createLaunchAppHandler(options),
		pressKeyCode: bindDriverCommand(
			enhancedDriver,
			enhancedDriver.pressKeyCode,
		),
		takeScreenshot(): Promise<string> {
			return webDriver.takeScreenshot();
		},
		terminateApp: bindDriverCommand(
			enhancedDriver,
			enhancedDriver.terminateApp,
		),
		async url(value: string): Promise<void> {
			await webDriver.url(value);
		},
	};
}

function extractDeviceUdid(
	capabilities: Record<string, unknown>,
): string | undefined {
	const candidateKeys = [
		'udid',
		'appium:udid',
		'deviceUDID',
		'deviceUdId',
		'deviceId',
	];

	for (const key of candidateKeys) {
		const value = capabilities[key];

		if (typeof value !== 'string') continue;
		if (value.trim().length <= 0) continue;

		return value;
	}

	return undefined;
}

export async function createAppiumSession(platform: DevicePlatform): Promise<{
	driver: AppiumDriver;
	identifiers: AppIdentifiers;
	managedDevice?: { platform: 'Android' | 'iOS'; udid: string };
}> {
	const capabilitiesPromise = loadAppiumCapabilities(platform);
	const serverConfigPromise = Promise.resolve(getAppiumServerConfig(platform));

	const { capabilities, managedDevice: managedDeviceConfig } =
		await capabilitiesPromise;
	const server = await serverConfigPromise;

	const webDriver = await remote({
		capabilities,
		connectionRetryCount: 3,
		connectionRetryTimeout: 90_000,
		logLevel: getAppiumLogLevel(),
		...server,
	});

	const identifiers = extractAppIdentifiers(capabilities);

	const driver = buildDriver({
		capabilities,
		identifiers,
		webDriver,
	});

	let managedDevice: { platform: 'Android' | 'iOS'; udid: string } | undefined;

	if (managedDeviceConfig) {
		let rawCapabilities: Record<string, unknown> = {};

		if (isCapabilityContainer(webDriver)) {
			if (isRecord(webDriver.capabilities)) {
				rawCapabilities = webDriver.capabilities;
			}
		}

		const udid = extractDeviceUdid(rawCapabilities);

		if (udid) {
			managedDevice = { platform: managedDeviceConfig.platform, udid };
		}
	}

	return { driver, identifiers, managedDevice };
}
