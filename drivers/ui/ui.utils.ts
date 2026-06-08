import type { DriverAdapter } from './ui.adapter';

type TypeName =
	| 'bigint'
	| 'boolean'
	| 'function'
	| 'number'
	| 'object'
	| 'string'
	| 'symbol'
	| 'undefined';

// biome-ignore format: Override formatting rules for better readability
type FromTypeName<T extends TypeName> =
	T extends 'bigint' ? bigint :
	T extends 'boolean' ? boolean :
	T extends 'function' ? (...rest: unknown[]) => unknown :
	T extends 'number' ? number :
	T extends 'string' ? string :
	T extends 'symbol' ? symbol :
	T extends 'undefined' ? undefined :
	object;

export function hasPropertyOfType<
	O extends object,
	P extends PropertyKey,
	T extends TypeName,
>(obj: O, property: P, type: T): obj is O & Record<P, FromTypeName<T>> {
	if (obj == null) return false;

	// Check if property exists (including prototype chain)
	if (!(property in obj)) return false;

	const value: unknown = Reflect.get(obj, property);

	if (type !== 'object') return typeof value === type;
	if (value === null) return false;

	return typeof value === 'object';
}

export async function navigateWithGoto(
	driver: DriverAdapter,
	url: string,
	options?: { missingGotoMessage?: string },
): Promise<void> {
	const trimmed = url?.trim();
	if (!trimmed) {
		throw new Error('Missing URL for navigation');
	}
	if (!hasPropertyOfType(driver, 'goto', 'function')) {
		throw new Error(
			options?.missingGotoMessage ??
				'Driver must implement goto for navigation',
		);
	}
	await driver.goto(trimmed);
}

export async function setFeatureGateForWeb(
	driver: DriverAdapter,
	key: string,
	value: boolean,
): Promise<void> {
	const required: [string, TypeName][] = [
		['goto', 'function'],
		['url', 'function'],
	];

	for (const [property, type] of required) {
		if (!hasPropertyOfType(driver, property, type)) {
			throw new Error(
				`'${property}' method is required and must be a typeof '${type}'`,
			);
		}
	}

	if (!driver.url) {
		throw new Error("'url' method is required but is undefined");
	}

	if (!driver.goto) {
		throw new Error("'goto' method is required but is undefined");
	}

	const currentUrl = driver.url();
	if (!currentUrl) {
		throw new Error(
			'setFeatureGateForWeb requires driver.url() to return a valid URL string, but it returned undefined',
		);
	}

	let url: URL;
	try {
		url = new URL(currentUrl);
	} catch (error) {
		const errorMessage = error instanceof Error ? error.message : String(error);
		throw new Error(
			`setFeatureGateForWeb failed to parse URL from driver.url(): ${errorMessage}. Received: ${currentUrl}`,
		);
	}

	url.searchParams.set(key, value.toString());
	await driver.goto(url.toString());
}
