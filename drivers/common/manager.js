/**
 * @template T
 */
export class BaseManager {
	#cache;
	#default = '';
	/** @type {Map<string, import('./manager.types').DriverFactory<T>>} */
	#factories = new Map();
	/** @type {Map<string, T>} */
	#instances = new Map();

	/**
	 * @param {ReadonlyArray<import('./manager.types').RegistryEntry<T>>} [entries]
	 * @param {import('./manager.types').BaseManagerOptions} [options]
	 */
	constructor(entries = [], options) {
		if (entries.length === 0) {
			throw new Error('At least one driver must be registered.');
		}

		this.#cache = Boolean(options?.cache);

		/** @type {[string, import('./manager.types').DriverFactory<T>][]} */
		const normalized = entries.map(([name, item]) => [
			name,
			typeof item === 'function'
				? /** @type {import('./manager.types').DriverFactory<T>} */ (item)
				: () => /** @type {T} */ (item),
		]);

		for (const [name, factory] of normalized) this.extend(name, factory);

		this.#default = options?.defaultName ?? normalized[0]?.[0] ?? '';
	}

	/**
	 * @param {string} name
	 * @param {import('./manager.types').DriverFactory<T>} factory
	 * @returns {void}
	 */
	extend(name, factory) {
		this.#factories.set(name, factory);
	}

	/**
	 * @param {string | null | undefined} name
	 * @returns {Promise<T>}
	 */
	async _resolve(name) {
		const key = name ?? this.#default;

		if (this.#cache) {
			const existing = this.#instances.get(key);

			if (existing) return existing;
		}

		const factory = this.#factories.get(key);

		if (!factory)
			throw new Error(
				`${this.constructor.name.replace('Manager', '')} driver not supported: ${key}`,
			);

		const instance = await Promise.resolve(factory());

		if (this.#cache) this.#instances.set(key, instance);

		return instance;
	}

	/**
	 * @param {string | null | undefined} [name]
	 * @returns {Promise<T>}
	 */
	get(name) {
		return this._resolve(name);
	}
}
