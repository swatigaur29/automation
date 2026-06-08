// cspell:ignoreWords majorleaguebaseball seatgeek tomorrowxtogether

import { createWriteStream, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { config as dotenvConfig } from 'dotenv';

dotenvConfig();

/** @type {string[]} */
const args = process.argv.slice(2);

const DEFAULT_EVENTS_URL = 'https://staging.junipersquare.com/v1/events';
const DEFAULT_LISTINGS_URL =
	'https://staging.junipersquare.com/v3/listings/{event_id}';
const DEFAULT_PER_PAGE = 50;
const DEFAULT_QUANTITY = 1;
const DEFAULT_SORT_ORDER = undefined;
const DEFAULT_OUTPUT_FORMAT = 'ndjson';
const DEFAULT_SAMPLE_SIZE = 3;
const DEFAULT_STAGNATION_PAGES = 5;
const LISTING_FAILURE_SAMPLE_LIMIT = 5;

const USAGE_MESSAGE = `Usage: node bin/find-events-by-delivery.js \\
  [--profile staging-web] \\
  [--listings-url <url>] \\
  [--events-url <url>] \\
  [--per-page <number>] \\
  [--max-events <number>] \\
  [--max-pages <number>] \\
  [--quantity <number>] \\
  [--sort-order <value>] \\
  [--delivery-type value]... \\
  [--ticket-type value]... \\
  [--transfer-type value]... \\
  [--category value]... \\
  [--metro value]... \\
  [--source value]... \\
  [--events-param key=value]... \\
  [--listings-param key=value]... \\
  [--header 'Header: value']... \\
  [--output <path>] \\
  [--output-format ndjson] \\
  [--format text|json] \\
  [--required-group value]... \\
  [--sample-size <number>] \\
  [--stagnation-pages <number>]
`;

/** @type {Map<string, string>} */
const TRANSFER_TYPE_MAP = new Map([
	['access', 'Access'],
	['majorleaguebaseball', 'MajorLeagueBaseball'],
	['mlb', 'MajorLeagueBaseball'],
	['paciolan', 'Paciolan'],
	['seatgeek', 'SeatGeek'],
	['ticketmaster', 'TicketMaster'],
	['tomorrowxtogether', 'TomorrowXTogether'],
]);

/**
 * @typedef {Object} ProfileConfig
 * @property {Record<string, string>=} eventsParams
 * @property {Record<string, string>} headers
 * @property {Record<string, string>=} listingsParams
 */

/** @type {Record<string, ProfileConfig>} */
const PROFILES = {
	'staging-web': {
		headers: {
			accept: '*/*',
			'accept-language': 'en-US,en;q=0.9',
			'cache-control': 'no-cache',
			'content-type': 'application/json',
			origin: 'https://staging.junipersquare.com',
			pf: 'automation',
			platform_type: 'automation',
			pragma: 'no-cache',
			referer: 'https://staging.junipersquare.com/',
			'user-agent': 'AutomationBot/1.0 (desktop_web)',
			'web-id': '00000000-0000-0000-0000-000000000000',
			'web-session-id': '00000000-0000-0000-0000-000000000000',
			'x-gt-enrollments': 'e30=',
		},
		listingsParams: {
			all_in_pricing: 'true',
			jitter_cheapest: '0',
			quantity: '2',
		},
	},
};

/**
 * @param {string} flag
 * @param {string | undefined=} fallback
 * @returns {string | undefined}
 */
function getFlagValue(flag, fallback = undefined) {
	const index = args.indexOf(flag);
	if (index === -1) return fallback;

	return args[index + 1] ?? fallback;
}

/**
 * @param {string} flag
 * @returns {boolean}
 */
function hasFlag(flag) {
	return args.includes(flag);
}

/**
 * @param {string} flag
 * @returns {string[]}
 */
function collectFlagValues(flag) {
	/** @type {string[]} */
	const values = [];

	for (let i = 0; i < args.length; i += 1) {
		if (args[i] !== flag) continue;
		if (!args[i + 1]) continue;

		const value = args[i + 1];
		if (!value) continue;

		values.push(value);
		i += 1;
	}

	return values;
}

/**
 * @param {string | undefined} value
 * @param {number} fallback
 * @returns {number}
 */
function parseNumber(value, fallback) {
	if (value === undefined) return fallback;

	const parsed = Number(value);

	return Number.isNaN(parsed) ? fallback : parsed;
}

/**
 * @param {string | null | undefined} value
 * @returns {string}
 */
function normalizeValue(value) {
	if (!value) return '';

	return String(value)
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '_')
		.replace(/^_+|_+$/g, '');
}

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
function isRecord(value) {
	return !!value && typeof value === 'object';
}

/**
 * @param {Array<[string, string | number | null | undefined]>} baseEntries
 * @param {string[]} extraEntries
 * @returns {URLSearchParams}
 */
function buildParams(baseEntries, extraEntries) {
	const params = new URLSearchParams();

	for (const entry of extraEntries) {
		const separator = entry.indexOf('=');
		const key = separator === -1 ? '' : entry.slice(0, separator);
		const value = separator === -1 ? undefined : entry.slice(separator + 1);

		if (!key) throw new Error(`Invalid param: ${entry}`);
		if (value === undefined) throw new Error(`Invalid param: ${entry}`);

		params.set(key, value);
	}

	baseEntries.forEach(([key, value]) => {
		if (value === undefined) return;
		if (value === null) return;
		if (params.has(key)) return;

		params.set(key, String(value));
	});

	return params;
}

/**
 * @param {string} url
 * @param {Record<string, string>} headers
 * @returns {Promise<any>}
 */
async function fetchJson(url, headers) {
	const response = await fetch(url, { headers });
	if (!response.ok)
		throw new Error(`Request failed ${response.status} for ${url}`);

	return response.json();
}

/**
 * @param {string} listingsUrl
 * @param {string} eventId
 * @param {URLSearchParams} params
 * @returns {string}
 */
function buildListingsUrl(listingsUrl, eventId, params) {
	const trimmed = listingsUrl.replace(/\/$/, '');
	let base = `${trimmed}/${eventId}`;

	if (trimmed.includes('{event_id}'))
		base = trimmed.replace('{event_id}', eventId);

	return `${base}?${params.toString()}`;
}

/**
 * @returns {Record<string, string>}
 */
function buildHeaders() {
	const headerEntries = collectFlagValues('--header');
	/** @type {Record<string, string>} */
	const headers = {};

	for (const entry of headerEntries) {
		const index = entry.indexOf(':');

		if (index === -1) throw new Error(`Invalid header: ${entry}`);

		const key = entry.slice(0, index).trim();
		const value = entry.slice(index + 1).trim();

		if (!key) continue;

		headers[key] = value;
	}

	return headers;
}

/**
 * @param {Record<string, string>=} paramsObject
 * @returns {string[]}
 */
function mapParamsObject(paramsObject) {
	if (!paramsObject) return [];

	const entries = Object.entries(paramsObject);
	entries.sort((left, right) => left[0].localeCompare(right[0]));

	return entries.map(([key, value]) => `${key}=${value}`);
}

/**
 * @param {string | undefined} profileName
 * @param {Record<string, string>} headers
 * @param {string[]} eventsParams
 * @param {string[]} listingsParams
 * @returns {{ headers: Record<string, string>; eventsParams: string[]; listingsParams: string[] }}
 */
function applyProfile(profileName, headers, eventsParams, listingsParams) {
	if (!profileName) return { eventsParams, headers, listingsParams };

	const profile = PROFILES[profileName];
	if (!profile) throw new Error(`Unknown profile: ${profileName}`);

	const mergedHeaders = { ...profile.headers, ...headers };

	const mergedEventsParams = [
		...mapParamsObject(profile.eventsParams),
		...eventsParams,
	];

	const mergedListingsParams = [
		...mapParamsObject(profile.listingsParams),
		...listingsParams,
	];

	return {
		eventsParams: mergedEventsParams,
		headers: mergedHeaders,
		listingsParams: mergedListingsParams,
	};
}

/**
 * @typedef {Object} Listing
 * @property {string=} delivery_type
 * @property {string=} id
 * @property {string=} source
 * @property {string=} ticket_type
 * @property {string=} transfer_type
 */

/**
 * @param {Listing} listing
 * @returns {string}
 */
function categorizeListing(listing) {
	const deliveryType = normalizeValue(listing.delivery_type);
	const ticketType = normalizeValue(listing.ticket_type);
	const transferType = normalizeValue(listing.transfer_type);

	if (transferType) {
		if (TRANSFER_TYPE_MAP.has(transferType))
			return `mobile_transfer:${TRANSFER_TYPE_MAP.get(transferType)}`;
	}

	if (ticketType.includes('mlb')) return 'mobile_transfer:MajorLeagueBaseball';
	if (deliveryType.includes('mail')) return 'mail_delivery';
	if (deliveryType.includes('ship')) return 'mail_delivery';
	if (deliveryType.includes('transfer')) return 'mobile_transfer:unknown';
	if (deliveryType.includes('mobile')) return 'mobile_delivery';

	return deliveryType ? `other:${deliveryType}` : 'unknown';
}

/**
 * @typedef {Object} EventSummary
 * @property {string | null} category
 * @property {string | null} category_group
 * @property {string} id
 * @property {string | null} metro
 * @property {string | null} name
 */

/**
 * @typedef {Object} ListingSummary
 * @property {string | null} category
 * @property {string | null} delivery_group
 * @property {string | null} delivery_type
 * @property {string} event_id
 * @property {string | null} event_name
 * @property {string | null} listing_id
 * @property {string | null} metro
 * @property {string | null} source
 * @property {string | null} ticket_type
 * @property {string | null} transfer_type
 */

/**
 * @typedef {Object} DeliveryReport
 * @property {Record<string, ListingSummary[]>} combination_samples
 * @property {Record<string, number>} combinations
 * @property {Record<string, number>} counts
 * @property {number} events_scanned
 * @property {number} listings_scanned
 * @property {number} match_count
 * @property {MatchFilters} match_filters
 * @property {ListingSummary[]} match_samples
 * @property {Record<string, ListingSummary[]>} samples
 */

/**
 * @param {ListingSummary[]} samples
 * @param {ListingSummary} entry
 * @param {number} limit
 * @returns {boolean | undefined}
 */
function upsertSample(samples, entry, limit) {
	if (samples.length >= limit) return;

	samples.push(entry);

	return true;
}

/**
 * @typedef {Object} MatchFilters
 * @property {string[]} categories
 * @property {string[]} deliveryTypes
 * @property {string[]} metros
 * @property {string[]} sources
 * @property {string[]} ticketTypes
 * @property {string[]} transferTypes
 */

/**
 * @param {string[]} values
 * @returns {string[]}
 */
function normalizeTargets(values) {
	const normalized = values
		.map((value) => normalizeValue(value))
		.filter((value) => value.length > 0);

	normalized.sort((left, right) => left.localeCompare(right));

	return [...new Set(normalized)];
}

/**
 * @param {string | null | undefined} value
 * @param {string[]} targets
 * @returns {boolean}
 */
function matchesField(value, targets) {
	if (targets.length === 0) return true;
	if (!value) return false;

	const normalized = normalizeValue(value);

	if (!normalized) return false;

	for (const target of targets) {
		if (normalized.includes(target)) return true;
	}

	return false;
}

/**
 * @param {ListingSummary} entry
 * @param {string[]} deliveryTypes
 * @returns {boolean}
 */
function matchesDeliveryFilters(entry, deliveryTypes) {
	if (deliveryTypes.length === 0) return true;
	if (matchesField(entry.delivery_group, deliveryTypes)) return true;
	if (matchesField(entry.delivery_type, deliveryTypes)) return true;

	return false;
}

/**
 * @param {ListingSummary} entry
 * @param {MatchFilters} filters
 * @returns {boolean}
 */
function matchesFilters(entry, filters) {
	if (!matchesField(entry.category, filters.categories)) return false;
	if (!matchesDeliveryFilters(entry, filters.deliveryTypes)) return false;
	if (!matchesField(entry.metro, filters.metros)) return false;
	if (!matchesField(entry.source, filters.sources)) return false;
	if (!matchesField(entry.ticket_type, filters.ticketTypes)) return false;
	if (!matchesField(entry.transfer_type, filters.transferTypes)) return false;

	return true;
}

/**
 * @param {MatchFilters} filters
 * @returns {boolean}
 */
function hasMatchFilters(filters) {
	if (filters.categories.length > 0) return true;
	if (filters.deliveryTypes.length > 0) return true;
	if (filters.metros.length > 0) return true;
	if (filters.sources.length > 0) return true;
	if (filters.ticketTypes.length > 0) return true;
	if (filters.transferTypes.length > 0) return true;

	return false;
}

/**
 * @returns {MatchFilters}
 */
function buildMatchFilters() {
	const categories = normalizeTargets(collectFlagValues('--category'));
	const deliveryTypes = normalizeTargets(collectFlagValues('--delivery-type'));
	const metros = normalizeTargets(collectFlagValues('--metro'));
	const sources = normalizeTargets(collectFlagValues('--source'));
	const ticketTypes = normalizeTargets(collectFlagValues('--ticket-type'));
	const transferTypes = normalizeTargets(collectFlagValues('--transfer-type'));

	return {
		categories,
		deliveryTypes,
		metros,
		sources,
		ticketTypes,
		transferTypes,
	};
}

/**
 * @returns {string[]}
 */
function buildRequiredGroups() {
	const overrides = normalizeTargets(collectFlagValues('--required-group'));
	if (overrides.length > 0) return overrides;

	const defaults = ['mail_delivery', 'mobile_delivery'];

	for (const transferType of TRANSFER_TYPE_MAP.values()) {
		defaults.push(`mobile_transfer:${transferType}`);
	}

	return normalizeTargets(defaults);
}

/**
 * @param {Map<string, { count: number; samples: ListingSummary[] }>} summary
 * @param {string[]} requiredGroups
 * @param {number} sampleSize
 * @returns {boolean}
 */
function hasRequiredGroupSamples(summary, requiredGroups, sampleSize) {
	const normalizedSummary = new Map();

	for (const [key, value] of summary.entries()) {
		normalizedSummary.set(normalizeValue(key), value);
	}

	for (const group of requiredGroups) {
		const entry = normalizedSummary.get(group);

		if (!entry) return false;
		if (entry.samples.length < sampleSize) return false;
	}

	return true;
}

/**
 * @param {Map<string, { count: number; samples: ListingSummary[] }>} summary
 * @param {number} sampleSize
 * @returns {boolean}
 */
function hasAllGroupSamples(summary, sampleSize) {
	if (summary.size === 0) return false;

	for (const entry of summary.values()) {
		if (entry.samples.length < sampleSize) return false;
	}

	return true;
}

/**
 * @param {boolean} hasFilters
 * @param {ListingSummary[]} matchSamples
 * @param {number} sampleSize
 * @param {Map<string, { count: number; samples: ListingSummary[] }>} summary
 * @param {string[]} requiredGroups
 * @returns {boolean}
 */
function shouldStopProcessing(
	hasFilters,
	matchSamples,
	sampleSize,
	summary,
	requiredGroups,
) {
	if (sampleSize <= 0) return false;

	if (hasFilters) {
		if (matchSamples.length >= sampleSize) return true;

		return false;
	}

	if (requiredGroups.length > 0) {
		return hasRequiredGroupSamples(summary, requiredGroups, sampleSize);
	}

	return hasAllGroupSamples(summary, sampleSize);
}

/**
 * @typedef {Object} OutputWriter
 * @property {string} format
 * @property {(record: unknown) => void} write
 * @property {() => Promise<void>} close
 */

/**
 * @param {string | undefined} outputPath
 * @param {string} outputFormat
 * @returns {OutputWriter | null}
 */
function createOutputWriter(outputPath, outputFormat) {
	if (!outputPath) return null;
	if (outputFormat !== 'ndjson') return null;

	const writer = createWriteStream(outputPath, { flags: 'w' });

	return {
		close() {
			return new Promise((resolve, reject) => {
				/**
				 * @param {Error | null} error
				 */
				function handleClose(error) {
					if (error) {
						reject(error);
						return;
					}

					resolve();
				}

				writer.end(handleClose);
			});
		},
		format: outputFormat,
		write(record) {
			writer.write(`${JSON.stringify(record)}\n`);
		},
	};
}

/**
 * @param {string | undefined} outputPath
 * @param {string | undefined} outputFormat
 * @returns {string}
 */
function resolveOutputFormat(outputPath, outputFormat) {
	if (!outputPath) return DEFAULT_OUTPUT_FORMAT;
	if (outputFormat) return outputFormat;
	if (outputPath.endsWith('.ndjson')) return 'ndjson';

	return DEFAULT_OUTPUT_FORMAT;
}

/**
 * @param {string} outputPath
 * @returns {void}
 */
function ensureOutputDirectory(outputPath) {
	const directory = dirname(outputPath);
	if (!directory || directory === '.') return;

	mkdirSync(directory, { recursive: true });
}

/**
 * @returns {void}
 */
function printUsage() {
	console.log(USAGE_MESSAGE);
}

/**
 * @returns {{ eventsUrl: string; listingsUrl: string }}
 */
function resolveApiUrls() {
	let eventsUrl = getFlagValue('--events-url');

	if (!eventsUrl) eventsUrl = process.env.EVENTS_URL;
	if (!eventsUrl) eventsUrl = DEFAULT_EVENTS_URL;

	let listingsUrl = getFlagValue('--listings-url');

	if (!listingsUrl) listingsUrl = process.env.LISTINGS_URL;
	if (!listingsUrl) listingsUrl = DEFAULT_LISTINGS_URL;

	return { eventsUrl, listingsUrl };
}

/**
 * @param {string | undefined} outputPath
 * @param {string | undefined} outputFormat
 * @returns {OutputWriter | null}
 */
function resolveOutputWriter(outputPath, outputFormat) {
	if (outputPath) ensureOutputDirectory(outputPath);

	return createOutputWriter(outputPath, outputFormat ?? DEFAULT_OUTPUT_FORMAT);
}

/**
 * @returns {{
 *   maxEvents: number;
 *   maxPages: number;
 *   perPage: number;
 *   quantity: number;
 *   sampleSize: number;
 *   stagnationPages: number;
 *   sortOrder: string | undefined;
 * }}
 */
function buildRunLimits() {
	const maxEvents = parseNumber(
		getFlagValue('--max-events'),
		Number.POSITIVE_INFINITY,
	);

	const maxPages = parseNumber(
		getFlagValue('--max-pages'),
		Number.POSITIVE_INFINITY,
	);

	const perPage = parseNumber(getFlagValue('--per-page'), DEFAULT_PER_PAGE);
	const quantity = parseNumber(getFlagValue('--quantity'), DEFAULT_QUANTITY);

	const sampleSize = parseNumber(
		getFlagValue('--sample-size'),
		DEFAULT_SAMPLE_SIZE,
	);

	const stagnationPages = parseNumber(
		getFlagValue('--stagnation-pages'),
		DEFAULT_STAGNATION_PAGES,
	);

	const sortOrder = getFlagValue('--sort-order', DEFAULT_SORT_ORDER);

	return {
		maxEvents,
		maxPages,
		perPage,
		quantity,
		sampleSize,
		sortOrder,
		stagnationPages,
	};
}

/**
 * @returns {{
 *   rawEventsParams: string[];
 *   rawHeaders: Record<string, string>;
 *   rawListingsParams: string[];
 *   profileName: string | undefined;
 * }}
 */
function buildProfileInputs() {
	return {
		profileName: getFlagValue('--profile'),
		rawEventsParams: collectFlagValues('--events-param'),
		rawHeaders: buildHeaders(),
		rawListingsParams: collectFlagValues('--listings-param'),
	};
}

/**
 * @returns {{
 *   matchFilters: MatchFilters;
 *   hasFilters: boolean;
 *   requiredGroups: string[];
 * }}
 */
function buildMatchConfig() {
	const matchFilters = buildMatchFilters();
	const hasFilters = hasMatchFilters(matchFilters);
	const requiredGroups = buildRequiredGroups();

	return { hasFilters, matchFilters, requiredGroups };
}

/**
 * @param {string | undefined} outputPath
 * @param {string | undefined} outputFormat
 * @returns {void}
 */
function validateOutputConfig(outputPath, outputFormat) {
	if (outputPath && outputFormat !== 'ndjson') {
		throw new Error('Output must be ndjson for streaming writes.');
	}
}

/**
 * @typedef {Object} RunConfig
 * @property {string} eventsUrl
 * @property {string} listingsUrl
 * @property {number} maxEvents
 * @property {number} maxPages
 * @property {number} perPage
 * @property {number} quantity
 * @property {number} sampleSize
 * @property {number} stagnationPages
 * @property {string | undefined} sortOrder
 * @property {Record<string, string>} headers
 * @property {string[]} eventsParams
 * @property {string[]} listingsParams
 * @property {MatchFilters} matchFilters
 * @property {boolean} hasFilters
 * @property {string[]} requiredGroups
 * @property {OutputWriter | null} outputWriter
 */

/**
 * @typedef {Object} ScanState
 * @property {Map<string, { count: number; samples: ListingSummary[] }>} comboSummary
 * @property {Map<string, { count: number; samples: ListingSummary[] }>} summary
 * @property {ListingSummary[]} matchSamples
 * @property {number} eventsScanned
 * @property {{ event_id: string; event_name: string | null; message: string }[]} listingFailures
 * @property {number} listingCount
 * @property {number} matchCount
 */

/**
 * @returns {ScanState}
 */
function createScanState() {
	return {
		comboSummary: new Map(),
		eventsScanned: 0,
		listingCount: 0,
		listingFailures: [],
		matchCount: 0,
		matchSamples: [],
		summary: new Map(),
	};
}

/**
 * @returns {RunConfig | null}
 */
function buildRunConfig() {
	if (hasFlag('--help')) {
		printUsage();

		return null;
	}

	const { eventsUrl, listingsUrl } = resolveApiUrls();
	const outputPath = getFlagValue('--output');

	const outputFormat = resolveOutputFormat(
		outputPath,
		getFlagValue('--output-format'),
	);

	validateOutputConfig(outputPath, outputFormat);

	const limits = buildRunLimits();
	const profileInputs = buildProfileInputs();
	const matchConfig = buildMatchConfig();

	const profileConfig = applyProfile(
		profileInputs.profileName,
		profileInputs.rawHeaders,
		profileInputs.rawEventsParams,
		profileInputs.rawListingsParams,
	);
	const outputWriter = resolveOutputWriter(outputPath, outputFormat);

	return {
		eventsParams: profileConfig.eventsParams,
		eventsUrl,
		hasFilters: matchConfig.hasFilters,
		headers: profileConfig.headers,
		listingsParams: profileConfig.listingsParams,
		listingsUrl,
		matchFilters: matchConfig.matchFilters,
		maxEvents: limits.maxEvents,
		maxPages: limits.maxPages,
		outputWriter,
		perPage: limits.perPage,
		quantity: limits.quantity,
		requiredGroups: matchConfig.requiredGroups,
		sampleSize: limits.sampleSize,
		sortOrder: limits.sortOrder,
		stagnationPages: limits.stagnationPages,
	};
}

/**
 * @param {unknown} item
 * @returns {EventSummary | null}
 */
function buildEventSummary(item) {
	if (!isRecord(item)) return null;

	const payload = item;
	const candidate = isRecord(payload.event) ? payload.event : payload;

	if (!isRecord(candidate)) return null;

	const event = candidate;

	if (!event.id) return null;

	let metro = null;

	if (isRecord(event.venue)) {
		if ('metro' in event.venue && typeof event.venue.metro === 'string')
			metro = event.venue.metro;
	}

	return {
		category: typeof event.category === 'string' ? event.category : null,
		category_group:
			typeof event.category_group === 'string' ? event.category_group : null,
		id: String(event.id),
		metro,
		name: typeof event.name === 'string' ? event.name : null,
	};
}

/**
 * @param {ScanState} state
 * @param {string} deliveryGroupKey
 * @returns {{ count: number; samples: ListingSummary[] }}
 */
function getSummaryEntry(state, deliveryGroupKey) {
	let summaryEntry = state.summary.get(deliveryGroupKey);

	if (!summaryEntry) {
		summaryEntry = { count: 0, samples: [] };
		state.summary.set(deliveryGroupKey, summaryEntry);
	}

	return summaryEntry;
}

/**
 * @param {ScanState} state
 * @param {ListingSummary} entry
 * @param {number} sampleSize
 * @returns {void}
 */
function updateComboSummary(state, entry, sampleSize) {
	const comboKey = [
		entry.delivery_group ?? 'unknown',
		entry.ticket_type ?? 'unknown',
		entry.transfer_type ?? 'unknown',
		entry.source ?? 'unknown',
	].join('|');

	let comboEntry = state.comboSummary.get(comboKey);

	if (!comboEntry) {
		comboEntry = { count: 0, samples: [] };
		state.comboSummary.set(comboKey, comboEntry);
	}

	comboEntry.count += 1;
	upsertSample(comboEntry.samples, entry, sampleSize);
}

/**
 * @param {RunConfig} runConfig
 * @param {ScanState} state
 * @param {ListingSummary} entry
 * @returns {void}
 */
function trackMatch(runConfig, state, entry) {
	state.matchCount += 1;
	upsertSample(state.matchSamples, entry, runConfig.sampleSize);

	if (runConfig.outputWriter) runConfig.outputWriter.write(entry);
}

/**
 * @param {RunConfig} runConfig
 * @param {ScanState} state
 * @param {ListingSummary} entry
 * @returns {void}
 */
function handleMatchFilters(runConfig, state, entry) {
	if (!runConfig.hasFilters) return;
	if (!matchesFilters(entry, runConfig.matchFilters)) return;

	trackMatch(runConfig, state, entry);
}

/**
 * @param {OutputWriter | null} outputWriter
 * @param {boolean | undefined} addedSample
 * @param {ListingSummary} entry
 * @returns {void}
 */
function writeSampleIfNeeded(outputWriter, addedSample, entry) {
	if (!outputWriter) return;
	if (!addedSample) return;

	outputWriter.write(entry);
}

/**
 * @param {RunConfig} runConfig
 * @param {ScanState} state
 * @param {number} previousMatchCount
 * @param {number} previousSummarySize
 * @param {number} stagnationCount
 * @returns {number}
 */
function updateStagnation(
	runConfig,
	state,
	previousMatchCount,
	previousSummarySize,
	stagnationCount,
) {
	if (runConfig.stagnationPages <= 0) return 0;

	if (runConfig.hasFilters) {
		if (state.matchCount > previousMatchCount) return 0;

		return stagnationCount + 1;
	}

	if (state.summary.size > previousSummarySize) return 0;

	return stagnationCount + 1;
}

/**
 * @param {number} stagnationCount
 * @param {number} stagnationPages
 * @returns {boolean}
 */
function shouldStopForStagnation(stagnationCount, stagnationPages) {
	if (stagnationPages <= 0) return false;
	if (stagnationCount < stagnationPages) return false;

	return true;
}

/**
 * @param {number} stagnationPages
 * @returns {void}
 */
function logStagnationStop(stagnationPages) {
	console.log(
		`Stopping after ${stagnationPages} pages with no new delivery groups.`,
	);
}

/**
 * @param {string | undefined} cursor
 * @param {number} page
 * @param {number} totalFetched
 * @param {number} stagnationCount
 * @param {boolean} shouldStop
 * @returns {{
 *   cursor: string | undefined;
 *   page: number;
 *   shouldStop: boolean;
 *   stagnationCount: number;
 *   totalFetched: number;
 * }}
 */
function buildPageState(
	cursor,
	page,
	totalFetched,
	stagnationCount,
	shouldStop,
) {
	return {
		cursor,
		page,
		shouldStop,
		stagnationCount,
		totalFetched,
	};
}

/**
 * @param {string | undefined} cursor
 * @param {number} page
 * @param {number} totalFetched
 * @param {number} stagnationCount
 * @param {string | null} message
 * @returns {{
 *   cursor: string | undefined;
 *   page: number;
 *   shouldStop: boolean;
 *   stagnationCount: number;
 *   totalFetched: number;
 * }}
 */
function stopPage(cursor, page, totalFetched, stagnationCount, message) {
	if (message) console.log(message);

	return buildPageState(cursor, page, totalFetched, stagnationCount, true);
}

/**
 * @param {RunConfig} runConfig
 * @param {ScanState} state
 * @param {number} previousMatchCount
 * @param {number} previousSummarySize
 * @param {number} stagnationCount
 * @param {string | undefined} cursor
 * @param {number} page
 * @param {number} totalFetched
 * @returns {{
 *   pageState: {
 *     cursor: string | undefined;
 *     page: number;
 *     shouldStop: boolean;
 *     stagnationCount: number;
 *     totalFetched: number;
 *   } | null;
 *   stagnationCount: number;
 * }}
 */
function applyStagnationStop(
	runConfig,
	state,
	previousMatchCount,
	previousSummarySize,
	stagnationCount,
	cursor,
	page,
	totalFetched,
) {
	const nextStagnationCount = updateStagnation(
		runConfig,
		state,
		previousMatchCount,
		previousSummarySize,
		stagnationCount,
	);

	if (
		!shouldStopForStagnation(nextStagnationCount, runConfig.stagnationPages)
	) {
		return { pageState: null, stagnationCount: nextStagnationCount };
	}

	logStagnationStop(runConfig.stagnationPages);

	return {
		pageState: stopPage(cursor, page, totalFetched, nextStagnationCount, null),
		stagnationCount: nextStagnationCount,
	};
}

/**
 * @param {any} eventsPayload
 * @param {ScanState} state
 * @param {string | undefined} cursor
 * @param {number} page
 * @param {number} totalFetched
 * @param {number} stagnationCount
 * @returns {{
 *   cursor: string | undefined;
 *   page: number;
 *   shouldStop: boolean;
 *   stagnationCount: number;
 *   totalFetched: number;
 * }}
 */
function finalizeEventsPage(
	eventsPayload,
	state,
	cursor,
	page,
	totalFetched,
	stagnationCount,
) {
	console.log(`Processed ${state.eventsScanned} events so far.`);

	if (!eventsPayload.more) {
		return buildPageState(cursor, page, totalFetched, stagnationCount, true);
	}

	if (!eventsPayload.cursor) {
		return buildPageState(cursor, page, totalFetched, stagnationCount, true);
	}

	return buildPageState(
		eventsPayload.cursor,
		page + 1,
		totalFetched,
		stagnationCount,
		false,
	);
}

/**
 * @param {RunConfig} runConfig
 * @param {ScanState} state
 * @param {string | undefined} cursor
 * @param {number} page
 * @param {number} totalFetched
 * @returns {Promise<{
 *   eventsPayload: any;
 *   previousMatchCount: number;
 *   previousSummarySize: number;
 *   remaining: number;
 *   slice: unknown[];
 * }>}
 */
async function loadEventsPage(runConfig, state, cursor, page, totalFetched) {
	console.log(`Fetching events page ${page} (cursor ${cursor ?? 'none'})...`);
	const previousSummarySize = state.summary.size;
	const previousMatchCount = state.matchCount;

	const { payload: eventsPayload, slice: batch } = await fetchEventsPage(
		runConfig,
		cursor,
	);

	const remaining = runConfig.maxEvents - totalFetched;
	const slice = batch.slice(0, remaining);
	console.log(`Fetched ${slice.length} events.`);

	return {
		eventsPayload,
		previousMatchCount,
		previousSummarySize,
		remaining,
		slice,
	};
}

/**
 * @param {RunConfig} runConfig
 * @param {ScanState} state
 * @param {string | undefined} cursor
 * @param {number} page
 * @param {number} totalFetched
 * @param {number} stagnationCount
 * @returns {Promise<{
 *   cursor: string | undefined;
 *   page: number;
 *   shouldStop: boolean;
 *   stagnationCount: number;
 *   totalFetched: number;
 * }>}
 */
async function processEventsPage(
	runConfig,
	state,
	cursor,
	page,
	totalFetched,
	stagnationCount,
) {
	const pageData = await loadEventsPage(
		runConfig,
		state,
		cursor,
		page,
		totalFetched,
	);

	const { eventsProcessed, shouldStop } = await processEventsBatch(
		runConfig,
		state,
		pageData.slice,
		pageData.remaining,
	);

	const nextTotalFetched = totalFetched + eventsProcessed;

	if (shouldStop) {
		return stopPage(
			cursor,
			page,
			nextTotalFetched,
			stagnationCount,
			'Stopping early after collecting requested samples.',
		);
	}

	const stagnationResult = applyStagnationStop(
		runConfig,
		state,
		pageData.previousMatchCount,
		pageData.previousSummarySize,
		stagnationCount,
		cursor,
		page,
		nextTotalFetched,
	);

	if (stagnationResult.pageState) return stagnationResult.pageState;

	return finalizeEventsPage(
		pageData.eventsPayload,
		state,
		cursor,
		page,
		nextTotalFetched,
		stagnationResult.stagnationCount,
	);
}

/**
 * @param {EventSummary} eventSummary
 * @param {string} message
 * @returns {{ event_id: string; event_name: string | null; message: string }}
 */
function buildListingFailure(eventSummary, message) {
	return {
		event_id: eventSummary.id,
		event_name: eventSummary.name,
		message,
	};
}

/**
 * @param {RunConfig} runConfig
 * @param {EventSummary} eventSummary
 * @returns {Promise<{
 *   entries: ListingSummary[];
 *   failure: { event_id: string; event_name: string | null; message: string } | null;
 * }>}
 */
async function fetchListingsForEvent(runConfig, eventSummary) {
	const listingParams = buildParams(
		[
			['quantity', runConfig.quantity],
			['sort_order', runConfig.sortOrder],
		],
		runConfig.listingsParams,
	);

	const listingUrl = buildListingsUrl(
		runConfig.listingsUrl,
		eventSummary.id,
		listingParams,
	);

	try {
		const payload = await fetchJson(listingUrl, runConfig.headers);
		const listings = Array.isArray(payload.listings) ? payload.listings : [];
		console.log(
			`Fetched ${listings.length} listings for event ${eventSummary.id}.`,
		);

		const entries = listings.map(
			/**
			 * @param {Listing} listing
			 * @returns {ListingSummary}
			 */
			function mapListing(listing) {
				const deliveryGroup = categorizeListing(listing);

				return {
					category: eventSummary.category,
					delivery_group: deliveryGroup,
					delivery_type: listing.delivery_type ?? null,
					event_id: eventSummary.id,
					event_name: eventSummary.name,
					listing_id: listing.id ?? null,
					metro: eventSummary.metro,
					source: listing.source ?? null,
					ticket_type: listing.ticket_type ?? null,
					transfer_type: listing.transfer_type ?? null,
				};
			},
		);

		return { entries, failure: null };
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		console.warn(
			`Skipping event ${eventSummary.id} due to listings error: ${message}`,
		);

		return {
			entries: [],
			failure: buildListingFailure(eventSummary, message),
		};
	}
}

/**
 * @param {RunConfig} runConfig
 * @param {ScanState} state
 * @param {ListingSummary} entry
 * @returns {boolean}
 */
function processListingEntry(runConfig, state, entry) {
	state.listingCount += 1;
	const deliveryGroupKey = entry.delivery_group ?? 'unknown';
	const summaryEntry = getSummaryEntry(state, deliveryGroupKey);

	summaryEntry.count += 1;

	const addedSample = upsertSample(
		summaryEntry.samples,
		entry,
		runConfig.sampleSize,
	);

	handleMatchFilters(runConfig, state, entry);

	if (!runConfig.hasFilters) {
		writeSampleIfNeeded(runConfig.outputWriter, addedSample, entry);
	}

	updateComboSummary(state, entry, runConfig.sampleSize);

	return shouldStopProcessing(
		runConfig.hasFilters,
		state.matchSamples,
		runConfig.sampleSize,
		state.summary,
		runConfig.requiredGroups,
	);
}

/**
 * @param {RunConfig} runConfig
 * @param {ScanState} state
 * @param {EventSummary} eventSummary
 * @returns {Promise<boolean>}
 */
async function processEvent(runConfig, state, eventSummary) {
	console.log(`Fetching listings for event ${eventSummary.id}...`);
	const { entries, failure } = await fetchListingsForEvent(
		runConfig,
		eventSummary,
	);

	if (failure) state.listingFailures.push(failure);

	for (const entry of entries) {
		const shouldStop = processListingEntry(runConfig, state, entry);

		if (shouldStop) return true;
	}

	return false;
}

/**
 * @param {RunConfig} runConfig
 * @param {string | undefined} cursor
 * @returns {Promise<{ payload: any; slice: unknown[] }>}
 */
async function fetchEventsPage(runConfig, cursor) {
	const pageParams = buildParams(
		[
			['per_page', runConfig.perPage],
			['cursor', cursor],
		],
		runConfig.eventsParams,
	);

	const eventsUrl = `${runConfig.eventsUrl}?${pageParams.toString()}`;
	const payload = await fetchJson(eventsUrl, runConfig.headers);
	const batch = Array.isArray(payload.events) ? payload.events : [];

	return { payload, slice: batch };
}

/**
 * @param {RunConfig} runConfig
 * @param {ScanState} state
 * @param {unknown[]} slice
 * @param {number} maxEvents
 * @returns {Promise<{ shouldStop: boolean; eventsProcessed: number }>}
 */
async function processEventsBatch(runConfig, state, slice, maxEvents) {
	let processed = 0;

	for (const item of slice) {
		if (processed >= maxEvents) break;

		const eventSummary = buildEventSummary(item);

		if (!eventSummary) continue;

		const shouldStop = await processEvent(runConfig, state, eventSummary);
		state.eventsScanned += 1;
		processed += 1;

		if (shouldStop) return { eventsProcessed: processed, shouldStop: true };
	}

	return { eventsProcessed: processed, shouldStop: false };
}

/**
 * @param {RunConfig} runConfig
 * @param {ScanState} state
 * @returns {Promise<void>}
 */
async function scanEvents(runConfig, state) {
	/** @type {string | undefined} */
	let cursor = getFlagValue('--cursor');
	let page = 1;
	let totalFetched = 0;
	let stagnationCount = 0;

	while (totalFetched < runConfig.maxEvents) {
		if (page > runConfig.maxPages) break;

		const pageState = await processEventsPage(
			runConfig,
			state,
			cursor,
			page,
			totalFetched,
			stagnationCount,
		);

		cursor = pageState.cursor;
		page = pageState.page;
		stagnationCount = pageState.stagnationCount;
		totalFetched = pageState.totalFetched;

		if (pageState.shouldStop) return;
	}
}

/**
 * @param {RunConfig} runConfig
 * @param {ScanState} state
 * @returns {DeliveryReport}
 */
function buildReport(runConfig, state) {
	return {
		combination_samples: Object.fromEntries(
			[...state.comboSummary.entries()].map(([key, value]) => [
				key,
				value.samples,
			]),
		),
		combinations: Object.fromEntries(
			[...state.comboSummary.entries()].map(([key, value]) => [
				key,
				value.count,
			]),
		),
		counts: Object.fromEntries(
			[...state.summary.entries()].map(([key, value]) => [key, value.count]),
		),
		events_scanned: state.eventsScanned,
		listings_scanned: state.listingCount,
		match_count: state.matchCount,
		match_filters: runConfig.matchFilters,
		match_samples: state.matchSamples,
		samples: Object.fromEntries(
			[...state.summary.entries()].map(([key, value]) => [key, value.samples]),
		),
	};
}

/**
 * @param {RunConfig} runConfig
 * @param {ScanState} state
 * @returns {Promise<void>}
 */
async function finalizeOutput(runConfig, state) {
	if (!runConfig.outputWriter) return;

	await runConfig.outputWriter.close();

	if (runConfig.hasFilters) return;

	if (state.summary.size === 0) {
		console.warn('No delivery groups found with listings.');
	}
}

/**
 * @param {RunConfig} runConfig
 * @param {DeliveryReport} report
 * @returns {void}
 */
function printReport(runConfig, report) {
	console.log(`Events scanned: ${report.events_scanned}`);
	console.log(`Listings scanned: ${report.listings_scanned}`);

	if (runConfig.hasFilters) console.log(`Match count: ${report.match_count}`);

	console.log('');

	if (runConfig.hasFilters) {
		printMatchSamples(report.match_samples);
	}

	printDeliveryGroupCounts(report.counts, report.samples);
	printDeliveryCombinations(report.combinations, report.combination_samples);
}

/**
 * @param {ListingSummary[]} samples
 * @returns {void}
 */
function printMatchSamples(samples) {
	console.log('Matching listings:');

	for (const sample of samples) {
		console.log(
			`- event ${sample.event_id} | listing ${sample.listing_id} | delivery=${sample.delivery_group ?? 'n/a'} | ticket=${sample.ticket_type ?? 'n/a'} | transfer=${sample.transfer_type ?? 'n/a'} | source=${sample.source ?? 'n/a'}`,
		);
	}

	console.log('');
}

/**
 * @param {Record<string, number>} counts
 * @param {Record<string, ListingSummary[]>} samples
 * @returns {void}
 */
function printDeliveryGroupCounts(counts, samples) {
	console.log('Delivery group counts:');

	for (const [key, value] of Object.entries(counts)) {
		console.log(`- ${key}: ${value}`);
		let groupSamples = samples[key];

		if (!groupSamples) groupSamples = [];

		for (const sample of groupSamples) {
			console.log(
				`  • event ${sample.event_id} | listing ${sample.listing_id} | delivery=${sample.delivery_group ?? 'n/a'} | ticket=${sample.ticket_type ?? 'n/a'} | transfer=${sample.transfer_type ?? 'n/a'} | source=${sample.source ?? 'n/a'}`,
			);
		}
	}

	console.log('');
}

/**
 * @param {Record<string, number>} combinations
 * @param {Record<string, ListingSummary[]>} samples
 * @returns {void}
 */
function printDeliveryCombinations(combinations, samples) {
	console.log('Delivery combinations:');
	for (const [key, value] of Object.entries(combinations)) {
		console.log(`- ${key}: ${value}`);
		let comboSamples = samples[key];

		if (!comboSamples) comboSamples = [];

		for (const sample of comboSamples) {
			console.log(
				`  • event ${sample.event_id} | listing ${sample.listing_id} | ${sample.event_name ?? 'unknown event'}`,
			);
		}
	}
}

/**
 * @param {ScanState} state
 * @returns {void}
 */
function assertNoListingFailures(state) {
	if (state.listingFailures.length === 0) return;

	const samples = state.listingFailures
		.slice(0, LISTING_FAILURE_SAMPLE_LIMIT)
		.map((failure) => {
			const eventName = failure.event_name ? ` (${failure.event_name})` : '';

			return `event ${failure.event_id}${eventName}: ${failure.message}`;
		});

	const remainder = state.listingFailures.length - samples.length;
	if (remainder > 0) samples.push(`${remainder} more listing failures`);

	throw new Error(
		[
			`Listing API failures made fixture output incomplete (${state.listingFailures.length} failed events).`,
			...samples,
		].join('\n'),
	);
}

/**
 * @returns {Promise<void>}
 */
async function run() {
	const config = buildRunConfig();

	if (!config) return;

	const state = createScanState();
	try {
		await scanEvents(config, state);
		assertNoListingFailures(state);
	} finally {
		await finalizeOutput(config, state);
	}
	const report = buildReport(config, state);

	const format = getFlagValue('--format', 'text');

	if (format === 'json') {
		console.log(JSON.stringify(report, null, 2));
		return;
	}

	printReport(config, report);
}

run().catch((error) => {
	let errorMessage = error;

	if (!error) {
		console.error(errorMessage);
		process.exitCode = 1;

		return;
	}

	if (error.message) errorMessage = error.message;

	console.error(errorMessage);
	process.exitCode = 1;
});
