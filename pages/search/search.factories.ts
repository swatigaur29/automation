import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import {
	SEARCH_SELECTORS_NATIVE,
	SEARCH_SELECTORS_WEB,
} from '#selectors/search.selectors';
import { SearchPage } from './search.page';

export function createNativeSearchPage(adapter: DriverAdapter): SearchPage {
	return new SearchPage(adapter, SEARCH_SELECTORS_NATIVE);
}

export function createWebSearchPage(adapter: DriverAdapter): SearchPage {
	return new SearchPage(adapter, SEARCH_SELECTORS_WEB);
}
