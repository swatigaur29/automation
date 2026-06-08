import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import {
	EVENT_SELECTORS_NATIVE,
	EVENT_SELECTORS_WEB,
} from '#selectors/event.selectors';
import { EventPage } from './event.page';

export function createNativeEventPage(adapter: DriverAdapter): EventPage {
	return new EventPage(adapter, EVENT_SELECTORS_NATIVE);
}

export function createWebEventPage(adapter: DriverAdapter): EventPage {
	return new EventPage(adapter, EVENT_SELECTORS_WEB);
}
