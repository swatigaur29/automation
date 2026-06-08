import { BaseManager } from '#drivers/common/manager.js';
import { NATIVE_DRIVER_REGISTRY } from '../../drivers.config';
import type { UiDriverInstance } from '../ui.types';

export class NativeManager extends BaseManager<UiDriverInstance> {
	constructor() {
		super(NATIVE_DRIVER_REGISTRY, { cache: false });
	}
}

const nativeManagerInstance = new NativeManager();

export function nativeManager(): NativeManager {
	return nativeManagerInstance;
}
