import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import { MARKETING_SELECTORS_WEB } from '#selectors/marketing.selectors';
import { PicksPage } from './picks.page';
import { PromoCodePage } from './promo-code.page';

export function createWebMarketingPage(adapter: DriverAdapter): PicksPage {
	return new PicksPage(adapter, MARKETING_SELECTORS_WEB);
}

export function createWebPromoCodePage(adapter: DriverAdapter): PromoCodePage {
	return new PromoCodePage(adapter, MARKETING_SELECTORS_WEB);
}
