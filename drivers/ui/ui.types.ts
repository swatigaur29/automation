import type { Platform } from '#support/config/runtime.config';
import type { DriverAdapter } from './ui.adapter';

export type UiDriverInstance = {
	adapter: DriverAdapter;
	close(): Promise<void>;
	platform: Platform;
};
