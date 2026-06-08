export interface ProviderContract<Adapter> {
	close(): Promise<void>;
	getAdapter(): Adapter;
	init(): Promise<void>;
}

export abstract class Provider<Adapter> implements ProviderContract<Adapter> {
	protected _adapter!: Adapter;
	protected _close?: () => Promise<void>;

	abstract init(): Promise<void>;

	async close(): Promise<void> {
		if (this._close) await this._close();
	}

	getAdapter(): Adapter {
		if (this._adapter) return this._adapter;

		throw new Error(
			`'${this.constructor.name}' not initialized. Call 'init()' first.`,
		);
	}
}
