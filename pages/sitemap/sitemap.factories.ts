import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import { SITEMAP_SELECTORS_WEB } from '#selectors/sitemap.selectors';
import { SitemapPage } from './sitemap.page';

export function createWebSitemapPage(adapter: DriverAdapter): SitemapPage {
	return new SitemapPage(adapter, SITEMAP_SELECTORS_WEB);
}
