/**
 * @template {object} T
 * @param {T} obj
 * @returns {Readonly<T>}
 */
export function freeze(obj) {
	const visited = new WeakSet();

	/**
	 * @param {T} subject
	 * @return {Readonly<T>}
	 */
	function _freeze(subject) {
		if (visited.has(subject)) return subject;

		visited.add(subject);

		Reflect.ownKeys(subject).forEach((key) => {
			// @ts-expect-error Reflect.ownKeys does not infer keys
			const value = subject[key];

			if (value && typeof value === 'object') _freeze(value);
		});

		return Object.freeze(subject);
	}

	return _freeze(obj);
}

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
export function isRecord(value) {
	return (
		typeof value === 'object' &&
		value !== null &&
		Object.prototype.toString.call(value) === '[object Object]'
	);
}
