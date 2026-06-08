import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import {
	assertNativeDevicePlatformBeforeSession,
	type Platform,
	RUNTIME,
} from '#support/config/runtime.config';
import { Provider, type ProviderContract } from '../common/provider';
import { browserManager } from './browser/browser.manager';
import { nativeManager } from './native/native.manager';
import type { UiDriverInstance } from './ui.types';

export interface DriverStrategyContract
	extends ProviderContract<DriverAdapter> {
	getPlatform(): Platform;
}

class DriverStrategyProvider
	extends Provider<DriverAdapter>
	implements DriverStrategyContract
{
	_platform!: Platform;
	_session?: UiDriverInstance;

	async init(): Promise<void> {
		assertNativeDevicePlatformBeforeSession();
		this._session =
			RUNTIME.platform === 'native'
				? await nativeManager().get()
				: await browserManager().get();

		this._adapter = this._session.adapter;
		this._platform = this._session.platform;
	}

	getPlatform(): Platform {
		if (this._platform) return this._platform;

		throw new Error(
			`'${this.constructor.name}' not initialized. Call 'init()' first.`,
		);
	}

	async close(): Promise<void> {
		if (this._session) await this._session.close();
	}
}

export function getDriverStrategyProvider(): DriverStrategyContract {
	return new DriverStrategyProvider();
}
