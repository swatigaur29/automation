import { BaseManager } from '#drivers/common/manager.js';
import { BROWSER_DRIVER_REGISTRY } from '../../drivers.config';
import type { UiDriverInstance } from '../ui.types';

export class BrowserManager extends BaseManager<UiDriverInstance> {
	constructor() {
		super(BROWSER_DRIVER_REGISTRY, { cache: false });
	}
}

const browserManagerInstance = new BrowserManager();

export function browserManager(): BrowserManager {
	return browserManagerInstance;
}
