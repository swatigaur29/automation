import { Provider, type ProviderContract } from '../../common/provider';
import type { DriverAdapter } from '../ui.adapter';
import { nativeManager } from './native.manager';

class NativeProvider
	extends Provider<DriverAdapter>
	implements ProviderContract<DriverAdapter>
{
	async init(): Promise<void> {
		const instance = await nativeManager().get();
		this._adapter = instance.adapter;
		this._close = instance.close.bind(instance);
	}
}

export function getNativeProvider(): ProviderContract<DriverAdapter> {
	return new NativeProvider();
}
