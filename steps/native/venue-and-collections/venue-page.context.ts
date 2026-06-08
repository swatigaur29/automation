import type { World } from '#support/world';
import { openEntityPage } from '../discovery/event-page.context';

export const DEFAULT_VENUE = 'Sphere';
export const EVENTS_LIST_SCROLL_PIXELS = 600;

const venueState = new WeakMap<World, { venue: string }>();

export function state(world: World): { venue: string } {
	const existing = venueState.get(world);
	if (existing) return existing;
	const next = { venue: DEFAULT_VENUE };
	venueState.set(world, next);
	return next;
}

export async function openVenuePage(
	world: World,
	venue = DEFAULT_VENUE,
): Promise<void> {
	state(world).venue = venue;
	await openEntityPage(world, 'venue', venue);
}

export function fieldsFromDocString(docString: string): string[] {
	return docString
		.split('\n')
		.map((line) =>
			line
				.trim()
				.replace(/^Event /i, '')
				.toLowerCase(),
		)
		.filter(Boolean);
}
