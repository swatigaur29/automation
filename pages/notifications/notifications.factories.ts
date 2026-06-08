import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import { NOTIFICATIONS_SELECTORS_WEB } from '#selectors/notifications.selectors';
import { NotificationsPage } from './notifications.page';

export function createWebNotificationsPage(
	adapter: DriverAdapter,
): NotificationsPage {
	return new NotificationsPage(adapter, NOTIFICATIONS_SELECTORS_WEB);
}
