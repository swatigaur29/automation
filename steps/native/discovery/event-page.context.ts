import type { DataTable } from '@cucumber/cucumber';
import type { ActionResult } from '#pages/event/event.page';
import { ensureNative as ensureNativePlatform } from '#support/native.utils';
import type { World } from '#support/world';

const CONTEXT = 'Native event page navigation steps';
export const DEFAULT_TIMEOUT_MS = 1_000;
export const EVENT_PAGE_TIMEOUT_MS = 20_000;

type EventPageState = {
	entity: string;
	pageType: string;
};

const eventPageState = new WeakMap<World, EventPageState>();

export function assertSuccess(result: ActionResult, context: string): void {
	if (!result.success) {
		throw new Error(`${context}: ${result.error ?? 'unknown error'}`);
	}
}

export function ensureNative(world: World): void {
	ensureNativePlatform.call(world, CONTEXT);
}

export function eventPage(world: World) {
	return world.getPage('native', 'event');
}

export function homePage(world: World) {
	return world.getPage('native', 'home');
}

export function searchPage(world: World) {
	return world.getPage('native', 'search');
}

export function tableValues(dataTable: DataTable): string[] {
	return dataTable
		.rows()
		.map((row) => row[0]?.trim() ?? '')
		.filter(Boolean);
}

export function currentEntityPage(world: World): EventPageState {
	const current = eventPageState.get(world);
	if (!current) {
		throw new Error('No native entity page has been opened in this scenario');
	}
	return current;
}

export async function openEntityPage(
	world: World,
	pageType: string,
	entity: string,
): Promise<void> {
	await searchPage(world).clickSearchBar();
	await searchPage(world).enterSearchQuery(entity);
	await searchPage(world).chooseSearchResult(entity);
	await verifyEntityPage(world, pageType, entity);
	eventPageState.set(world, { entity, pageType });
}

export async function verifyEntityPage(
	world: World,
	pageType: string,
	entity: string,
): Promise<void> {
	const normalizedType = pageType.trim().toLowerCase();
	assertSuccess(
		await eventPage(world).waitForNativeTextStrict(
			entity,
			EVENT_PAGE_TIMEOUT_MS,
		),
		`Expected native ${normalizedType} page for ${entity}`,
	);
}
