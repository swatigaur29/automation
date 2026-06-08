export type DriverFactory<T> = () => T | Promise<T>;

export type Registrable<T> = DriverFactory<T> | T;

export type RegistryEntry<T> = readonly [name: string, item: Registrable<T>];

export type BaseManagerOptions = {
	cache?: boolean;
	defaultName?: string;
};

export declare class BaseManager<T> {
	constructor(
		entries?: ReadonlyArray<RegistryEntry<T>>,
		options?: BaseManagerOptions,
	);

	extend(name: string, factory: DriverFactory<T>): void;
	protected _resolve(name?: string | null): Promise<T>;
	get(name?: string | null): Promise<T>;
}
