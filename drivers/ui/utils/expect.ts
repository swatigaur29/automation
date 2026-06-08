import { strict as assert } from 'node:assert';

export type Timeout = { timeout?: number };
export type Text = string | RegExp;

export interface ElementMatchers {
	readonly not: ElementMatchers;
	toBeVisible(opts?: Timeout): Promise<void>;
	toContainText(expected: Text, opts?: Timeout): Promise<void>;
	toExist(opts?: Timeout): Promise<void>;
	toHaveAttribute(name: string, expected?: Text, opts?: Timeout): Promise<void>;
	toHaveText(expected: Text, opts?: Timeout): Promise<void>;
	// Adapter-specific: Playwright checks input values; Appium may fall back to text.
	toHaveValue(expected: Text, opts?: Timeout): Promise<void>;
}

export interface UniversalExpect {
	assert: {
		deepEqual: typeof assert.deepEqual;
		equal: typeof assert.equal;
		fail: typeof assert.fail;
		match: typeof assert.match;
		notDeepEqual: typeof assert.notDeepEqual;
		notEqual: typeof assert.notEqual;
		ok: typeof assert.ok;
		rejects: typeof assert.rejects;
		throws: typeof assert.throws;
	};
	element(target: unknown | string): ElementMatchers;
	toBeGreaterThan(actual: number, expected: number): void;
	toContain(actual: string, expected: string): void;
}

/** The only contract the universal layer needs. */
export interface ExpectBridge {
	attribute(
		subject: unknown,
		negate: boolean,
		name: string,
		value?: Text,
		opts?: Timeout,
	): Promise<void>;
	resolve(selector: string): unknown;
	exist(subject: unknown, negate: boolean, opts?: Timeout): Promise<void>;
	text(
		subject: unknown,
		negate: boolean,
		exp: Text,
		opts?: Timeout,
	): Promise<void>;
	textContains(
		subject: unknown,
		negate: boolean,
		value: Text,
		opts?: Timeout,
	): Promise<void>;
	visible(subject: unknown, negate: boolean, opts?: Timeout): Promise<void>;
	value(
		subject: unknown,
		negate: boolean,
		expected: Text,
		opts?: Timeout,
	): Promise<void>;
	toBeGreaterThan(actual: number, expected: number): void;
	toContain(actual: string, expected: string): void;
}

function makeElementMatchers(
	bridge: ExpectBridge,
	subject: unknown,
	negate: boolean,
): ElementMatchers {
	async function toBeVisible(opts?: Timeout): Promise<void> {
		await bridge.visible(subject, negate, opts);
	}

	async function toExist(opts?: Timeout): Promise<void> {
		await bridge.exist(subject, negate, opts);
	}

	async function toHaveText(expected: Text, opts?: Timeout): Promise<void> {
		await bridge.text(subject, negate, expected, opts);
	}

	async function toContainText(expected: Text, opts?: Timeout): Promise<void> {
		await bridge.textContains(subject, negate, expected, opts);
	}

	async function toHaveAttribute(
		name: string,
		expected?: Text,
		opts?: Timeout,
	): Promise<void> {
		await bridge.attribute(subject, negate, name, expected, opts);
	}

	async function toHaveValue(expected: Text, opts?: Timeout): Promise<void> {
		await bridge.value(subject, negate, expected, opts);
	}

	function notGetter(): ElementMatchers {
		return makeElementMatchers(bridge, subject, !negate);
	}

	return {
		get not() {
			return notGetter();
		},
		toBeVisible,
		toContainText,
		toExist,
		toHaveAttribute,
		toHaveText,
		toHaveValue,
	};
}

export function createUniversalExpect(bridge: ExpectBridge): UniversalExpect {
	function element(target: unknown | string): ElementMatchers {
		let targetElement = target;

		if (typeof target === 'string') {
			targetElement = bridge.resolve(target);
		}

		return makeElementMatchers(bridge, targetElement, false);
	}

	function toBeGreaterThan(actual: number, expected: number): void {
		bridge.toBeGreaterThan(actual, expected);
	}

	function toContain(actual: string, expected: string): void {
		bridge.toContain(actual, expected);
	}

	return {
		assert: {
			deepEqual: assert.deepEqual,
			equal: assert.equal,
			fail: assert.fail,
			match: assert.match,
			notDeepEqual: assert.notDeepEqual,
			notEqual: assert.notEqual,
			ok: assert.ok,
			rejects: assert.rejects,
			throws: assert.throws,
		},
		element,
		toBeGreaterThan,
		toContain,
	};
}
