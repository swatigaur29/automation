import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import { JUNIPER_SQUARE_SELECTORS_WEB } from '#selectors/juniper-square.selectors';
import { JuniperSquarePage } from './juniper-square.page';

export function createWebJuniperSquarePage(
	adapter: DriverAdapter,
): JuniperSquarePage {
	return new JuniperSquarePage(adapter, JUNIPER_SQUARE_SELECTORS_WEB);
}
