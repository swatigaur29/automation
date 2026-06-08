import { Provider, type ProviderContract } from '../../common/provider';
import type { DriverAdapter } from '../ui.adapter';
import { browserManager } from './browser.manager';

class BrowserProvider
	extends Provider<DriverAdapter>
	implements ProviderContract<DriverAdapter>
{
	async init(): Promise<void> {
		const instance = await browserManager().get();
		this._adapter = instance.adapter;
		this._close = instance.close.bind(instance);
	}
}

export function getBrowserProvider(): ProviderContract<DriverAdapter> {
	return new BrowserProvider();
}
