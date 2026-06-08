import type {
	createNativeAccountPage,
	createWebAccountPage,
} from './account/account.factories';
import type { createNativeAskPage } from './ask/ask.factories';
import type {
	createNativeAuthPage,
	createWebAuthPage,
} from './auth/auth.factories';
import type {
	createNativeCheckoutPage,
	createWebCheckoutPage,
} from './checkout/checkout.factories';
import type { createNativeDeepLinksPage } from './deep-links/deep-links.factories';
import type { createWebEdgeCasesPage } from './edge-cases/edge-cases.factories';
import type {
	createNativeEventPage,
	createWebEventPage,
} from './event/event.factories';
import type {
	createNativeHomePage,
	createWebHomePage,
} from './home/home.factories';
import type { createWebJuniperSquarePage } from './juniper-square/juniper-square.factories';
import type {
	createNativeListingPage,
	createWebListingPage,
} from './listing/listing.factories';
import type {
	createNativeListingDetailPage,
	createWebListingDetailPage,
} from './listing-details/listing-detail.factories';
import type {
	createWebMarketingPage,
	createWebPromoCodePage,
} from './marketing/marketing.factories';
import type { createWebNotificationsPage } from './notifications/notifications.factories';
import type { createWebPurchasePage } from './purchase/purchase.factories';
import type {
	createNativeSearchPage,
	createWebSearchPage,
} from './search/search.factories';
import type { createNativeSellPage } from './sell/sell.factories';
import type { createWebSitemapPage } from './sitemap/sitemap.factories';

export type PageFactories = {
	native: {
		account: typeof createNativeAccountPage;
		ask: typeof createNativeAskPage;
		auth: typeof createNativeAuthPage;
		checkout: typeof createNativeCheckoutPage;
		deepLinks: typeof createNativeDeepLinksPage;
		event: typeof createNativeEventPage;
		home: typeof createNativeHomePage;
		listing: typeof createNativeListingPage;
		listingDetail: typeof createNativeListingDetailPage;
		search: typeof createNativeSearchPage;
		sell: typeof createNativeSellPage;
	};
	web: {
		account: typeof createWebAccountPage;
		auth: typeof createWebAuthPage;
		checkout: typeof createWebCheckoutPage;
		edgeCases: typeof createWebEdgeCasesPage;
		event: typeof createWebEventPage;
		home: typeof createWebHomePage;
		juniperSquare: typeof createWebJuniperSquarePage;
		listing: typeof createWebListingPage;
		listingDetail: typeof createWebListingDetailPage;
		marketing: typeof createWebMarketingPage;
		notifications: typeof createWebNotificationsPage;
		promoCode: typeof createWebPromoCodePage;
		purchase: typeof createWebPurchasePage;
		search: typeof createWebSearchPage;
		sitemap: typeof createWebSitemapPage;
	};
};

type ReturnTypes<T> = {
	[K in keyof T]: T[K] extends (...args: infer _P) => infer R ? R : T[K];
};

export type Pages = {
	native: ReturnTypes<PageFactories['native']>;
	web: ReturnTypes<PageFactories['web']>;
};
