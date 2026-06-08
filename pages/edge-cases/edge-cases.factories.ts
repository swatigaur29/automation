import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import { EDGE_CASES_SELECTORS_WEB } from '#selectors/edge-cases.selectors';
import { EdgeCasesPage } from './edge-cases.page';

export function createWebEdgeCasesPage(adapter: DriverAdapter): EdgeCasesPage {
	return new EdgeCasesPage(adapter, EDGE_CASES_SELECTORS_WEB);
}
