import { RUNTIME } from '#support/config/runtime.config';
import type { UiDriverInstance } from '../ui.types';
import { killEmulator } from './android.emulator';
import { AppiumAdapter } from './appium.adapter';
import { createAppiumSession } from './appium-session.factory';
import { shutdownSimulator } from './ios.emulator';

export async function createAppiumDriver(): Promise<UiDriverInstance> {
	const { driver, identifiers, managedDevice } = await createAppiumSession(
		RUNTIME.device,
	);

	const adapter = new AppiumAdapter(driver, RUNTIME.device, identifiers);
	let emulatorStopped: boolean = false;

	return {
		adapter,
		async close() {
			try {
				if (driver?.deleteSession) await driver.deleteSession();
			} catch (error) {
				console.warn('Could not delete Appium session', error);
			}

			if (emulatorStopped) return;
			if (!managedDevice?.udid) return;

			emulatorStopped = true;

			if (managedDevice.platform === 'Android')
				await killEmulator(managedDevice.udid);
			else if (managedDevice.platform === 'iOS')
				await shutdownSimulator(managedDevice.udid);
		},
		platform: 'native',
	};
}
