import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import { PURCHASE_SELECTORS_WEB } from '#selectors/purchase.selectors';
import { PurchasePage } from './purchase.page';

export function createWebPurchasePage(adapter: DriverAdapter): PurchasePage {
	return new PurchasePage(adapter, PURCHASE_SELECTORS_WEB);
}
