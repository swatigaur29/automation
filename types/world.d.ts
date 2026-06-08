import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import type { Pages } from '#pages/pages.config';
import type { Platform } from '#support/config/runtime.config';

type PageStore = { [Key in keyof Pages]: Partial<Pages[Key]> };

declare module '@cucumber/cucumber' {
	interface IWorld {
		adapter: DriverAdapter;
		platform: Platform;
		setPage<T extends keyof PageStore, K extends keyof PageStore[T]>(
			type: T,
			key: K,
			value: PageStore[T][K],
		): void;
		[key: string]: unknown;
	}
}
