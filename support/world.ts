import type { IWorldOptions } from '@cucumber/cucumber';
import { setWorldConstructor } from '@cucumber/cucumber';
import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import type { DriverStrategyContract } from '#drivers/ui/ui.provider';
import { getDriverStrategyProvider } from '#drivers/ui/ui.provider';
import type { Pages } from '#pages/pages.config';
import type { Platform } from '#support/config/runtime.config';
import type {
	AutomationAuditRecord,
	AutomationAuditTrail,
} from './automation-audit';

type PageStore = { [Key in keyof Pages]: Partial<Pages[Key]> };

export type LastSelectionMethod =
	| 'selects a different listing'
	| 'selects a different map pin';

export type HttpResponseSnapshot = {
	body: string;
	headers: Record<string, string>;
	status: number;
	url: string;
};

type ReleaseSmokeState = {
	chosenDealType?: string;
	chosenDeliveryType?: string;
	chosenDisclosure?: string;
	chosenEventDate?: string;
	chosenEventName?: string;
	chosenEventTime?: string;
	chosenEventVenue?: string;
	chosenPinPrice?: string;
	chosenRow?: string;
	chosenSection?: string;
	chosenTag?: string;
	chosenTicketQuantity?: string;
};

export class World {
	adapter!: DriverAdapter; // Instantiated in `init()`
	attach?: import('@cucumber/cucumber').IWorld['attach'];
	/** Set in `support/hooks.ts` Before; used to branch shared steps (e.g. ticket selection) by feature file. */
	currentFeatureUri?: string;
	currentScenarioName?: string;
	currentScenarioTags: readonly string[] = [];
	#pages: PageStore = { native: {}, web: {} };
	platform: Platform = 'web';
	videoPath?: string;
	#strategy: DriverStrategyContract = getDriverStrategyProvider();
	#auditRecords: AutomationAuditRecord[] = [];

	/** Email address used by the deleted account in account-deletion Scenario 3 (isolated per scenario). */
	deletedAccountEmail?: string;

	/** Back-navigation checkout scenario state (isolated per scenario). */
	lastSelectionMethod?: LastSelectionMethod;
	pricePerTicket?: string;
	selectedSeatDescription?: string;
	selectedSeatQuantity?: string;

	/** Insurance checkout scenario state (isolated per scenario). */
	insuranceAmount?: string;
	checkoutTotal?: string;

	/** Active payment provider selected by the scenario. */
	activePaymentProvider?: string;

	/** Event listing scenario state (chosen deal or listing price). */
	chosenListingPrice?: string;
	chosenEventDate = '';
	chosenEventPrice = '';
	chosenEventTime = '';
	chosenEventTitle = '';
	chosenVenueName = '';

	/** Request-level redirect/response scenario state. */
	expectedRedirectValue?: string;
	lastHttpResponse?: HttpResponseSnapshot;
	legacyRedirectRoute?: string;
	requestUserAgent?: string;

	/** Release smoke delta scenario state. */
	releaseSmoke: ReleaseSmokeState = {};

	constructor(options: IWorldOptions) {
		this.attach = options.attach;
	}

	getPage<T extends keyof PageStore, K extends keyof PageStore[T]>(
		type: T,
		key: K,
	): NonNullable<PageStore[T][K]> {
		if (this.#pages[type][key]) return this.#pages[type][key];

		throw new Error(
			`Page "${String(key)}" not set for platform "${String(type)}"`,
		);
	}

	hasPage<T extends keyof PageStore, K extends keyof PageStore[T]>(
		type: T,
		key: K,
	): boolean {
		return this.#pages[type][key] !== undefined;
	}

	setPage<T extends keyof PageStore, K extends keyof PageStore[T]>(
		type: T,
		key: K,
		value: PageStore[T][K],
	): void {
		if (this.#pages[type][key]) return;

		this.#pages[type][key] = value;
	}

	resetPages(): void {
		this.#pages = { native: {}, web: {} };
	}

	recordAudit(record: Omit<AutomationAuditRecord, 'timestamp'>): void {
		this.#auditRecords.push({
			...record,
			timestamp: new Date().toISOString(),
		});
	}

	hasAuditRecords(): boolean {
		return this.#auditRecords.length > 0;
	}

	buildAuditTrail(): AutomationAuditTrail {
		return {
			records: [...this.#auditRecords],
			scenario: {
				name: this.currentScenarioName ?? '',
				platform: this.platform,
				uri: this.currentFeatureUri,
			},
		};
	}

	resetAuditRecords(): void {
		this.#auditRecords = [];
	}

	async close(): Promise<void> {
		this.resetPages();
		this.resetAuditRecords();
		this.currentFeatureUri = undefined;
		this.currentScenarioName = undefined;
		this.currentScenarioTags = [];
		await this.#strategy.close();
	}

	async init(): Promise<void> {
		// Prevent double initialization - if adapter already exists, skip
		if (this.adapter) return;

		await this.#strategy.init();

		this.adapter = this.#strategy.getAdapter();
		this.platform = this.#strategy.getPlatform();
	}
}

setWorldConstructor(World);
