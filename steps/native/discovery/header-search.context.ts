import { ensureNative as ensureNativePlatform } from '#support/native.utils';
import type { World } from '#support/world';

const CONTEXT = 'Native header search steps';
export const DEFAULT_TIMEOUT_MS = 1_000;
export const DISCOVER_TIMEOUT_MS = 5_000;

type HeaderSearchState = {
	dateRange: string;
	location: string;
	query: string;
};

const searchState = new WeakMap<World, HeaderSearchState>();

export function ensureNative(world: World): void {
	ensureNativePlatform.call(world, CONTEXT);
}

export function state(world: World): HeaderSearchState {
	const existing = searchState.get(world);
	if (existing) return existing;
	const next = { dateRange: '', location: '', query: '' };
	searchState.set(world, next);
	return next;
}

export function homePage(world: World) {
	return world.getPage('native', 'home');
}

export function searchPage(world: World) {
	return world.getPage('native', 'search');
}

export async function enterQuery(world: World, query: string): Promise<void> {
	state(world).query = query;
	await searchPage(world).enterSearchQuery(query);
}
