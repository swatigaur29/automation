import { appendFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from 'dotenv';
import { convertFeatureFileToJSON } from 'gherkin-parse';
import { google } from 'googleapis';
import {
	hasProperties,
	hasSteps,
	hasType,
	isBackground,
	isObject,
	isScenario,
} from './gherkin-utils.js';

config();

const TEST_STATUS = {
	FAILED: 'Failed',
	IN_PROGRESS: 'In Progress',
	NOT_TESTED: 'Not tested',
	PASSED: 'Passed',
};

const GH_REPO_ROOT = process.env.GITHUB_REPO_ROOT;
const LINEAR_API_URL = 'https://api.linear.app/graphql';

const header = [
	'Status',
	'Feature',
	'Scenario',
	'Steps',
	'Assigned QA',
	'File Path',
	'Tags',
];

/**
 * @typedef {Object} ManualScenario
 * @property {string} feature
 * @property {boolean} isMobile
 * @property {boolean} isWeb
 * @property {string} path
 * @property {string} scenario
 * @property {string} steps
 * @property {string} tags
 */

const FEATURE_DIR = resolve(
	dirname(fileURLToPath(import.meta.url)),
	'../features',
);

const SHARED_DRIVE_ID = process.env.GOOGLE_DRIVE_ID;

const SHEET_TABS = {
	mobile: 'Manual Checklist (Mobile)',
	web: 'Manual Checklist (Web)',
};

/**
 * @typedef {Object} ReleaseMetadata
 * @property {string} releaseType
 * @property {string} releaseUrl
 * @property {string} sourceRepository
 * @property {string} sourceSha
 * @property {string} tag
 * @property {string} version
 */

/**
 * @typedef {Object} LinearResult
 * @property {string} identifier
 * @property {string} url
 */

/**
 * @typedef {Object} LinearApiPayload
 * @property {{ issueCreate?: { issue?: Partial<LinearResult> | null, success?: boolean } }=} data
 * @property {{ message?: string }[]=} errors
 */

/**
 * @returns {ReleaseMetadata}
 */
function getReleaseMetadata() {
	return {
		releaseType: process.env.RELEASE_EVENT_TYPE || '',
		releaseUrl: process.env.RELEASE_URL || '',
		sourceRepository: process.env.RELEASE_SOURCE_REPOSITORY || '',
		sourceSha: process.env.RELEASE_SOURCE_SHA || '',
		tag: process.env.RELEASE_TAG || '',
		version: process.env.RELEASE_VERSION || '',
	};
}

/**
 * @param {ReleaseMetadata} metadata
 * @returns {string}
 */
function getReleaseLabel(metadata) {
	return metadata.version || metadata.tag || metadata.releaseType || '';
}

/**
 * @param {ReleaseMetadata} metadata
 * @returns {string}
 */
function getSheetTitle(metadata) {
	const label = getReleaseLabel(metadata);
	const date = new Date().toISOString().slice(0, 10);

	return label
		? `Manual Test Checklist ${label} ${date}`
		: `Manual Test Checklist ${date}`;
}

/**
 * @param {string} name
 * @param {string} value
 * @returns {void}
 */
function setGithubOutput(name, value) {
	const outputPath = process.env.GITHUB_OUTPUT;

	if (!outputPath) return;

	appendFileSync(outputPath, `${name}=${value}\n`);
}

/**
 * @param {unknown} error
 * @returns {string}
 */
function getErrorMessage(error) {
	if (!error) return '';

	if (typeof error === 'object') {
		return 'message' in error ? `${error.message}` : '';
	}

	try {
		return JSON.stringify(error);
	} catch {
		// No catch
	}

	return '';
}

/**
 * @returns {import('googleapis').Auth.JWT}
 */
function authorize() {
	const base64 = process.env.GOOGLE_DRIVE_CREDENTIALS;

	if (!base64) throw new Error('❌ Missing GOOGLE_DRIVE_CREDENTIALS in env');

	/** @type {{ client_email?: string; private_key?: string; sub?: string }} */
	let credentials;

	try {
		credentials = JSON.parse(Buffer.from(base64, 'base64').toString('utf-8'));
	} catch (error) {
		throw new Error(
			`❌ Invalid GOOGLE_DRIVE_CREDENTIALS format: ${getErrorMessage(error)}`,
		);
	}

	const email = credentials.client_email || '';
	const key = credentials.private_key || '';

	if (!email || !key) {
		throw new Error(
			'❌ GOOGLE_DRIVE_CREDENTIALS is missing required fields (client_email/private_key)',
		);
	}

	return new google.auth.JWT({
		email,
		key,
		scopes: [
			'https://www.googleapis.com/auth/spreadsheets',
			'https://www.googleapis.com/auth/drive',
		],
	});
}

/**
 * Recursively collect all `.feature` files from a directory
 * @param {string} dir
 * @returns {string[]}
 */
function getFeatureFiles(dir) {
	let entries;

	try {
		entries = readdirSync(dir, { withFileTypes: true });
	} catch (error) {
		console.warn(`⚠️ Cannot read directory ${dir}: ${getErrorMessage(error)}`);

		return [];
	}

	return entries.flatMap((entry) => {
		const fullPath = join(dir, entry.name);

		if (entry.isDirectory()) return getFeatureFiles(fullPath);
		if (entry.name.endsWith('.feature')) return [fullPath];

		return [];
	});
}

/** @typedef {unknown} ScenarioLike */

/**
 * @typedef {Object} FormatParams
 * @property {string} featureName
 * @property {string} filePath
 * @property {ScenarioLike} child
 * @property {string[]} tagList
 * @property {readonly unknown[]} backgroundSteps
 * @property {Record<string, string>=} exampleData
 */

/**
 * @typedef {Object} BuildParams
 * @property {readonly unknown[]} backgroundSteps
 * @property {ScenarioLike} child
 * @property {string} featureName
 * @property {string} filePath
 * @property {string[]} tagList
 */

/**
 * @typedef {Object} ExpandParams
 * @property {readonly unknown[]} backgroundSteps
 * @property {ScenarioLike} child
 * @property {string} featureName
 * @property {string} filePath
 * @property {string[]} tagList
 */

/**
 * @param {Record<string, string>} exampleData
 * @returns {(text: string) => string}
 */
function interpolateWith(exampleData) {
	return function interpolate(text) {
		return text.replace(
			/<([^>]+)>/g,
			(_, key) => exampleData[key] || `<${key}>`,
		);
	};
}

/**
 * @param {unknown} step
 * @returns {{ type: 'DocString', content: string } | { type: 'DataTable', rows: Array<{ cells: Array<{ value: string }> }> } | null}
 */
function getAltArgument(step) {
	if (!hasProperties(step, 'argument')) return null;

	const arg = step.argument;

	if (hasType(arg, 'DocString') && hasProperties(arg, 'content')) {
		return { content: String(arg.content ?? ''), type: 'DocString' };
	}

	if (hasType(arg, 'DataTable') && 'rows' in arg && Array.isArray(arg.rows)) {
		return { rows: arg.rows, type: 'DataTable' };
	}

	return null;
}

/**
 * @param {unknown} step
 * @param {(text: string) => string} interpolate
 * @returns {string}
 */

function renderStep(step, interpolate) {
	const base = `- ${getStepKeyword(step)}${interpolate(getStepText(step))}`;
	const doc = renderDocStringIfPresent(step, base, interpolate);

	if (doc) return doc;

	const table = renderDataTableIfPresent(step, base, interpolate);

	if (table) return table;

	return base;
}

/**
 * @param {unknown} step
 * @returns {string}
 */
function getStepKeyword(step) {
	if (!hasProperties(step, 'keyword')) return '';

	return String(step.keyword ?? '');
}

/**
 * @param {unknown} step
 * @returns {string}
 */
function getStepText(step) {
	if (!hasProperties(step, 'text')) return '';

	return String(step.text ?? '');
}

/**
 * @param {unknown} step
 * @param {string} base
 * @param {(value: string) => string} interpolate
 * @returns {string | null}
 */
function renderDocStringIfPresent(step, base, interpolate) {
	if (
		hasProperties(step, 'docString') &&
		hasProperties(step.docString, 'content')
	) {
		return `${base}\n"""\n${interpolate(String(step.docString.content ?? ''))}\n"""`.replaceAll(
			'\n',
			'\n\t',
		);
	}

	const alt = getAltArgument(step);

	if (alt?.type !== 'DocString') return null;

	return `${base}\n"""\n${interpolate(alt.content || '')}\n"""`.replaceAll(
		'\n',
		'\n\t',
	);
}

/**
 * @param {unknown} step
 * @param {string} base
 * @param {(value: string) => string} interpolate
 * @returns {string | null}
 */
function renderDataTableIfPresent(step, base, interpolate) {
	if (hasProperties(step, 'dataTable') && isObject(step.dataTable)) {
		const rows =
			'rows' in step.dataTable && Array.isArray(step.dataTable.rows)
				? step.dataTable.rows
				: [];

		const lines = renderTableLines(rows, interpolate);

		return `${base}\n${lines.join('\n')}`.replaceAll('\n', '\n\t');
	}

	const alt = getAltArgument(step);

	if (alt?.type !== 'DataTable') return null;

	const lines = renderTableLines(alt.rows, interpolate);

	return `${base}\n${lines.join('\n')}`.replaceAll('\n', '\n\t');
}

/**
 * @param {readonly unknown[]} rows
 * @param {(value: string) => string} interpolate
 * @returns {string[]}
 */
function renderTableLines(rows, interpolate) {
	/** @type {string[]} */
	const lines = [];

	for (const row of rows) {
		const cells =
			hasProperties(row, 'cells') && Array.isArray(row.cells) ? row.cells : [];

		/** @type {string[]} */
		const parts = [];

		for (const cell of cells) parts.push(interpolate(String(cell.value ?? '')));

		lines.push(`| ${parts.join(' | ')} |`);
	}
	return lines;
}

/**
 * @param {readonly unknown[]} backgroundSteps
 * @param {ScenarioLike} child
 * @returns {readonly unknown[]}
 */
function getAllSteps(backgroundSteps, child) {
	const steps = hasSteps(child) ? child.steps : [];

	return [...backgroundSteps, ...steps];
}

/**
 * @param {unknown} subject
 * @returns {string[]}
 */
function extractTagNames(subject) {
	if (!isObject(subject)) return [];

	const tags = Reflect.get(subject, 'tags');

	if (!Array.isArray(tags)) return [];

	/** @type {string[]} */
	const names = [];

	for (const tag of tags) {
		if (!hasProperties(tag, 'name')) continue;
		names.push(String(Reflect.get(tag, 'name') ?? ''));
	}

	return names;
}

/**
 * @param {FormatParams} params
 * @returns {ManualScenario | null}
 */
function formatManualScenario(params) {
	const {
		featureName,
		filePath,
		child,
		tagList,
		backgroundSteps,
		exampleData = {},
	} = params;

	const interpolate = interpolateWith(exampleData);
	const allSteps = getAllSteps(backgroundSteps, child);
	const scenarioTags = extractTagNames(child);
	const effectiveTags = [...new Set([...tagList, ...scenarioTags])];

	effectiveTags.sort();

	if (!effectiveTags.includes('@manual')) return null;

	/** @type {string[]} */
	const stepLines = [];

	for (const value of allSteps) stepLines.push(renderStep(value, interpolate));

	const steps = stepLines.join('\n');

	return {
		feature: String(featureName ?? ''),
		isMobile:
			effectiveTags.includes('@android') ||
			effectiveTags.includes('@ios') ||
			effectiveTags.includes('@native'),
		isWeb: effectiveTags.includes('@web'),
		path: relative(process.cwd(), filePath),
		scenario: interpolate(
			String(hasProperties(child, 'name') ? child.name : ''),
		),
		steps,
		tags: effectiveTags.join(', '),
	};
}

/**
 * @param {ScenarioLike} scenario
 * @returns {boolean}
 */
function isOutline(scenario) {
	if (!hasProperties(scenario, 'examples')) return false;

	return Array.isArray(scenario.examples) && scenario.examples.length > 0;
}

/**
 * Build a ManualScenario for a single (non-outline) scenario
 * @param {BuildParams} params
 * @returns {ManualScenario | null}
 */
function buildSingleScenario(params) {
	const { backgroundSteps, child, featureName, filePath, tagList } = params;

	return formatManualScenario({
		backgroundSteps,
		child,
		exampleData: {},
		featureName,
		filePath,
		tagList,
	});
}

/**
 * @param {string[]} headerList
 * @param {{ cells: { value: string }[] }} row
 * @returns {Record<string, string>}
 */
function buildExampleData(headerList, row) {
	/** @type {string[]} */
	const values = [];

	for (const cell of row.cells) values.push(cell.value);

	/** @type {Record<string, string>} */
	const out = {};

	for (let index = 0; index < headerList.length; index += 1) {
		const key = headerList[index] ?? '';

		if (!key) continue;

		out[key] = values[index] ?? '';
	}

	return out;
}

/**
 * @param {ExpandParams} params
 * @returns {ManualScenario[]}
 */
function expandScenarioOutline(params) {
	const { backgroundSteps, child, featureName, filePath, tagList } = params;

	/** @type {ManualScenario[]} */
	const out = [];
	const examples = normalizeExamples(child);

	for (const example of examples) {
		const headerList = extractExampleHeader(example);

		if (headerList.length === 0) continue;

		const rows = extractExampleBodyRows(example);

		for (const row of rows) {
			const exampleData = buildExampleData(headerList, row);

			const scenario = formatManualScenario({
				backgroundSteps,
				child,
				exampleData,
				featureName,
				filePath,
				tagList,
			});

			if (scenario) out.push(scenario);
		}
	}

	return out;
}

/**
 * @param {unknown} value
 * @param {string} key
 * @returns {unknown}
 */
function getProp(value, key) {
	if (!isObject(value)) return undefined;

	return Reflect.get(value, key);
}

/**
 * @param {unknown} scenario
 * @returns {readonly unknown[]}
 */
function normalizeExamples(scenario) {
	if (!isObject(scenario)) return [];

	const examples = getProp(scenario, 'examples');

	return Array.isArray(examples) ? examples : [];
}

/**
 * @param {unknown} example
 * @returns {string[]}
 */
function extractExampleHeader(example) {
	/** @type {string[]} */
	const headerList = [];

	if (!isObject(example)) return headerList;

	const headerObj = getProp(example, 'tableHeader');

	// If there's no header object, return empty
	if (!isObject(headerObj)) return headerList;

	const cells = getProp(headerObj, 'cells');

	if (!Array.isArray(cells)) return headerList;

	for (const cell of cells)
		headerList.push(String(getProp(cell, 'value') ?? ''));

	return headerList;
}

/**
 * @param {unknown} example
 * @returns {{ cells: { value: string }[] }[]}
 */
function extractExampleBodyRows(example) {
	if (!isObject(example)) return [];

	const body = getProp(example, 'tableBody');

	return Array.isArray(body) ? body : [];
}

/**
 * @param {import('@cucumber/messages').Feature} feature
 * @returns {readonly unknown[]}
 */
function getBackgroundStepsFromFeature(feature) {
	const children = feature.children ?? [];
	const withWrapper = children.find((child) => isBackground(child));

	if (withWrapper?.background?.steps) return withWrapper.background.steps;

	const direct = children.find((child) => hasType(child, 'Background'));

	if (direct && hasSteps(direct)) return direct.steps;

	return [];
}

/**
 * @param {ScenarioLike} child
 * @param {readonly unknown[]} backgroundSteps
 * @param {string} featureName
 * @param {string} filePath
 * @param {string[]} tagList
 * @returns {ManualScenario[]}
 */
function scenariosFromChild(
	child,
	backgroundSteps,
	featureName,
	filePath,
	tagList,
) {
	if (!isOutline(child)) {
		const one = buildSingleScenario({
			backgroundSteps,
			child,
			featureName,
			filePath,
			tagList,
		});

		return one ? [one] : [];
	}

	return expandScenarioOutline({
		backgroundSteps,
		child,
		featureName,
		filePath,
		tagList,
	});
}

/**
 * @param {string} filePath
 * @returns {ManualScenario[]}
 */
function extractManualScenarios(filePath) {
	let parsed;

	try {
		parsed = convertFeatureFileToJSON(filePath);
	} catch (error) {
		console.warn(`⚠️ Failed to parse ${filePath}: ${getErrorMessage(error)}`);

		return [];
	}

	const feature = parsed.feature;

	if (!feature) return [];

	const name = String(feature.name ?? '');

	/** @type {string[]} */
	const tagList = [];

	for (const tag of feature.tags ?? []) tagList.push(tag.name);

	/** @type {ManualScenario[]} */
	const result = [];

	const backgroundSteps = getBackgroundStepsFromFeature(feature);
	const children = feature.children ?? [];

	for (const childAny of children) {
		const scenarioNode = normalizeScenarioNode(childAny);

		if (!scenarioNode) continue;

		result.push(
			...scenariosFromChild(
				scenarioNode,
				backgroundSteps,
				name,
				filePath,
				tagList,
			),
		);
	}

	return result;
}

/**
 * @param {unknown} childAny
 * @returns {ScenarioLike | null}
 */
function normalizeScenarioNode(childAny) {
	if (!isObject(childAny)) return null;

	if (isScenario(childAny)) {
		const wrapped = childAny.scenario;

		return wrapped || null;
	}

	if (hasType(childAny, 'Scenario') || hasType(childAny, 'ScenarioOutline')) {
		return childAny;
	}

	return null;
}

/**
 * @param {ManualScenario[]} scenarios
 * @returns {Record<'mobile' | 'web', ManualScenario[]>}
 */
function splitScenarios(scenarios) {
	return {
		mobile: scenarios.filter((scenario) => scenario.isMobile),
		web: scenarios.filter((scenario) => scenario.isWeb),
	};
}

/**
 * @param {import('googleapis').drive_v3.Drive} client
 * @param {string} title
 * @param {string} id
 * @returns {Promise<string | null>}
 */
async function createSheetInSharedDrive(client, title, id) {
	const response = await client.files.create({
		fields: 'id',
		requestBody: {
			mimeType: 'application/vnd.google-apps.spreadsheet',
			name: title,
			parents: [id],
		},
		supportsAllDrives: true,
	});

	return response.data.id ?? null;
}

/**
 * @param {import('googleapis').sheets_v4.Sheets} client
 * @param {string} id
 * @returns {Promise<void>}
 */
async function createTabs(client, id) {
	await client.spreadsheets.batchUpdate({
		requestBody: {
			requests: Object.values(SHEET_TABS).map((title) => ({
				addSheet: { properties: { title } },
			})),
		},
		spreadsheetId: id,
	});
}

/**
 * @param {import('googleapis').sheets_v4.Sheets} sheets
 * @param {string} id
 * @param {string} name
 * @param {ManualScenario[]} rowList
 * @returns {Promise<void>}
 */
async function writeTab(sheets, id, name, rowList) {
	const values = [
		header,
		...rowList.map((row) => [
			'', // Checkbox
			row.feature,
			row.scenario,
			row.steps,
			'', // Assigned QA
			`=HYPERLINK("${GH_REPO_ROOT}${row.path}", "/${row.path}")`,
			row.tags,
		]),
	];

	await sheets.spreadsheets.values.update({
		range: `${name}!A1`,
		requestBody: { values },
		spreadsheetId: id,
		valueInputOption: 'USER_ENTERED',
	});

	console.log(`📄 Wrote ${rowList.length} rows to "${name}"`);
}

/**
 * @param {import('googleapis').sheets_v4.Sheets} sheetList
 * @param {string} id
 * @param {string} name
 * @param {number} rows
 * @returns {Promise<void>}
 */

// biome-ignore lint/complexity/noExcessiveLinesPerFunction: Mostly config
async function setupSheetFormatting(sheetList, id, name, rows) {
	const sheetMeta = await sheetList.spreadsheets.get({
		includeGridData: false,
		spreadsheetId: id,
	});

	const sheet = sheetMeta.data.sheets?.find(
		(item) => item.properties?.title === name,
	);

	if (!sheet) throw new Error(`Sheet "${name}" not found`);

	const sheetId = sheet.properties?.sheetId;

	await sheetList.spreadsheets.batchUpdate({
		requestBody: {
			requests: [
				// Freeze header row and status column
				{
					updateSheetProperties: {
						fields:
							'gridProperties.frozenRowCount,gridProperties.frozenColumnCount',
						properties: {
							gridProperties: {
								frozenColumnCount: 1,
								frozenRowCount: 1,
							},
							sheetId,
						},
					},
				},
				// Format header to be centered and warp
				{
					repeatCell: {
						cell: {
							userEnteredFormat: {
								horizontalAlignment: 'CENTER',
								textFormat: { bold: true },
								verticalAlignment: 'MIDDLE',
								wrapStrategy: 'WRAP',
							},
						},
						fields:
							'userEnteredFormat(textFormat,wrapStrategy,horizontalAlignment,verticalAlignment)',
						range: {
							endRowIndex: 1,
							sheetId,
							startRowIndex: 0,
						},
					},
				},
				// Format header to be 40px tall
				{
					updateDimensionProperties: {
						fields: 'pixelSize',
						properties: { pixelSize: 40 },
						range: {
							dimension: 'ROWS',
							endIndex: 1,
							sheetId,
							startIndex: 0,
						},
					},
				},
				// Add filters to header columns
				{
					setBasicFilter: {
						filter: {
							range: {
								endColumnIndex: header.length,
								endRowIndex: rows + 1,
								sheetId,
								startColumnIndex: 0,
								startRowIndex: 0,
							},
						},
					},
				},
				// Auto size columns and rows
				{
					autoResizeDimensions: {
						dimensions: {
							dimension: 'COLUMNS',
							endIndex: header.length,
							sheetId,
							startIndex: 1,
						},
					},
				},
				// Center status column values
				{
					repeatCell: {
						cell: {
							userEnteredFormat: {
								horizontalAlignment: 'CENTER',
							},
						},
						fields: 'userEnteredFormat.horizontalAlignment',
						range: {
							endColumnIndex: 1,
							sheetId,
							startColumnIndex: 0,
							startRowIndex: 1,
						},
					},
				},
				// Set a width on the assigned QA field
				{
					updateDimensionProperties: {
						fields: 'pixelSize',
						properties: {
							pixelSize: 160,
						},
						range: {
							dimension: 'COLUMNS',
							endIndex: 5,
							sheetId,
							startIndex: 4,
						},
					},
				},
				// Format "body" cells to top left and wrap
				{
					repeatCell: {
						cell: {
							userEnteredFormat: {
								horizontalAlignment: 'LEFT',
								verticalAlignment: 'TOP',
								wrapStrategy: 'WRAP',
							},
						},
						fields:
							'userEnteredFormat(wrapStrategy,horizontalAlignment,verticalAlignment)',
						range: {
							endColumnIndex: header.length,
							sheetId,
							startColumnIndex: 0,
							startRowIndex: 1,
						},
					},
				},
				// Set status field
				{
					updateCells: {
						fields: 'dataValidation,userEnteredValue',
						rows: Array(rows).fill({
							values: [
								{
									dataValidation: {
										condition: {
											type: 'ONE_OF_LIST',
											values: [
												{ userEnteredValue: TEST_STATUS.NOT_TESTED },
												{ userEnteredValue: TEST_STATUS.IN_PROGRESS },
												{ userEnteredValue: TEST_STATUS.PASSED },
												{ userEnteredValue: TEST_STATUS.FAILED },
											],
										},
										showCustomUi: true,
										strict: true,
									},
									userEnteredValue: { stringValue: TEST_STATUS.NOT_TESTED },
								},
							],
						}),
						start: {
							columnIndex: 0,
							rowIndex: 1,
							sheetId,
						},
					},
				},
				// Set status field conditional formatting (BG colors)
				{
					addConditionalFormatRule: {
						rule: {
							booleanRule: {
								condition: {
									type: 'TEXT_EQ',
									values: [{ userEnteredValue: TEST_STATUS.NOT_TESTED }],
								},
								format: {
									backgroundColor: { blue: 0.94, green: 0.94, red: 0.94 },
									textFormat: {
										foregroundColor: { blue: 0.4, green: 0.4, red: 0.4 },
									},
								},
							},
							ranges: [
								{
									endColumnIndex: 1,
									sheetId,
									startColumnIndex: 0,
									startRowIndex: 1,
								},
							],
						},
					},
				},
				{
					addConditionalFormatRule: {
						rule: {
							booleanRule: {
								condition: {
									type: 'TEXT_EQ',
									values: [{ userEnteredValue: TEST_STATUS.IN_PROGRESS }],
								},
								format: {
									backgroundColor: { blue: 1, green: 0.91, red: 0.85 },
									textFormat: {
										foregroundColor: { blue: 0.6, green: 0.3, red: 0.1 },
									},
								},
							},
							ranges: [
								{
									endColumnIndex: 1,
									sheetId,
									startColumnIndex: 0,
									startRowIndex: 1,
								},
							],
						},
					},
				},
				{
					addConditionalFormatRule: {
						rule: {
							booleanRule: {
								condition: {
									type: 'TEXT_EQ',
									values: [{ userEnteredValue: TEST_STATUS.PASSED }],
								},
								format: {
									backgroundColor: { blue: 0.89, green: 1, red: 0.89 },
									textFormat: {
										foregroundColor: { blue: 0.2, green: 0.5, red: 0.2 },
									},
								},
							},
							ranges: [
								{
									endColumnIndex: 1,
									sheetId,
									startColumnIndex: 0,
									startRowIndex: 1,
								},
							],
						},
					},
				},
				{
					addConditionalFormatRule: {
						rule: {
							booleanRule: {
								condition: {
									type: 'TEXT_EQ',
									values: [{ userEnteredValue: TEST_STATUS.FAILED }],
								},
								format: {
									backgroundColor: { blue: 0.85, green: 0.85, red: 1 },
									textFormat: {
										foregroundColor: { blue: 0, green: 0, red: 0.7 },
									},
								},
							},
							ranges: [
								{
									endColumnIndex: 1,
									sheetId,
									startColumnIndex: 0,
									startRowIndex: 1,
								},
							],
						},
					},
				},
			],
		},
		spreadsheetId: id,
	});
}

/**
 * @param {import('googleapis').sheets_v4.Sheets} sheetList
 * @param {string} id
 * @returns {Promise<void>}
 */
async function deleteDefaultSheet(sheetList, id) {
	const meta = await sheetList.spreadsheets.get({ spreadsheetId: id });
	const sheets = meta.data.sheets || [];

	const allowed = new Set(Object.values(SHEET_TABS));

	// Delete any sheet that isn't one of our explicitly created tabs
	const deletions = sheets
		.filter((ws) => {
			const title = ws.properties?.title || '';
			return title && !allowed.has(title);
		})
		.map((ws) => ws.properties?.sheetId)
		.filter((sid) => typeof sid === 'number');

	if (!deletions.length) {
		console.warn('⚠️ No extra sheet to remove');
		return;
	}

	await sheetList.spreadsheets.batchUpdate({
		requestBody: {
			requests: deletions.map((sheetId) => ({ deleteSheet: { sheetId } })),
		},
		spreadsheetId: id,
	});

	console.log(`🗑️  Removed ${deletions.length} extra sheet(s)`);
}

/**
 * @returns {{ apiKey: string; teamId: string } | null}
 */
function getLinearConfig() {
	const apiKey = process.env.LINEAR_API_KEY || '';
	const teamId = process.env.LINEAR_TEAM_ID || '';

	if (apiKey && teamId) return { apiKey, teamId };

	const missing = [
		['LINEAR_API_KEY', apiKey],
		['LINEAR_TEAM_ID', teamId],
	]
		.filter(([, value]) => !value)
		.map(([name]) => name);

	console.log(
		`ℹ️ Skipped Linear issue creation; missing optional env: ${missing.join(', ')}`,
	);

	return null;
}

/**
 * @param {string} value
 * @returns {string[]}
 */
function parseListEnv(value) {
	return value
		.split(',')
		.map((item) => item.trim())
		.filter(Boolean);
}

/**
 * @param {ReleaseMetadata} metadata
 * @param {string} sheetUrl
 * @returns {string}
 */
function buildLinearDescription(metadata, sheetUrl) {
	const lines = [
		`Manual checklist: ${sheetUrl}`,
		'',
		'Release metadata:',
		`- Type: ${metadata.releaseType || 'n/a'}`,
		`- Version: ${metadata.version || 'n/a'}`,
		`- Tag: ${metadata.tag || 'n/a'}`,
		`- Source repository: ${metadata.sourceRepository || 'n/a'}`,
		`- Source SHA: ${metadata.sourceSha || 'n/a'}`,
		`- Release URL: ${metadata.releaseUrl || 'n/a'}`,
	];

	return lines.join('\n');
}

/**
 * @param {ReleaseMetadata} metadata
 * @returns {string}
 */
function getLinearTitle(metadata) {
	const label = getReleaseLabel(metadata);

	return label
		? `Manual release checklist: ${label}`
		: 'Manual release checklist';
}

/**
 * @param {ReleaseMetadata} metadata
 * @param {string} sheetUrl
 * @param {string} teamId
 * @returns {Record<string, unknown>}
 */
function buildLinearIssueInput(metadata, sheetUrl, teamId) {
	/** @type {Record<string, unknown>} */
	const input = {
		description: buildLinearDescription(metadata, sheetUrl),
		teamId,
		title: getLinearTitle(metadata),
	};

	const optionalFields = {
		assigneeId: process.env.LINEAR_ASSIGNEE_ID || '',
		projectId: process.env.LINEAR_PROJECT_ID || '',
		stateId: process.env.LINEAR_STATE_ID || '',
	};

	for (const [key, value] of Object.entries(optionalFields)) {
		if (value) input[key] = value;
	}

	const labelIds = parseListEnv(process.env.LINEAR_LABEL_IDS || '');

	if (labelIds.length > 0) input.labelIds = labelIds;

	return input;
}

/**
 * @param {string} apiKey
 * @param {Record<string, unknown>} input
 * @returns {Promise<LinearResult>}
 */
async function createLinearIssue(apiKey, input) {
	const response = await fetch(LINEAR_API_URL, {
		body: JSON.stringify({
			query: `
				mutation CreateManualChecklistIssue($input: IssueCreateInput!) {
					issueCreate(input: $input) {
						success
						issue {
							identifier
							url
						}
					}
				}
			`,
			variables: { input },
		}),
		headers: {
			Authorization: apiKey,
			'Content-Type': 'application/json',
		},
		method: 'POST',
	});

	const payload = /** @type {LinearApiPayload} */ (await response.json());

	if (!response.ok || payload.errors?.length) {
		throw new Error(
			`Linear API failed: ${JSON.stringify(payload.errors || payload)}`,
		);
	}

	const issue = payload.data?.issueCreate?.issue;

	if (
		!payload.data?.issueCreate?.success ||
		!issue?.identifier ||
		!issue?.url
	) {
		throw new Error(`Linear API returned no issue: ${JSON.stringify(payload)}`);
	}

	return {
		identifier: issue.identifier,
		url: issue.url,
	};
}

/**
 * @param {ReleaseMetadata} metadata
 * @param {string} sheetUrl
 * @returns {Promise<LinearResult | null>}
 */
async function createLinearIssueIfConfigured(metadata, sheetUrl) {
	const configValue = getLinearConfig();

	if (!configValue) return null;

	try {
		const issue = await createLinearIssue(
			configValue.apiKey,
			buildLinearIssueInput(metadata, sheetUrl, configValue.teamId),
		);

		console.log(`✅ Created Linear issue ${issue.identifier}: ${issue.url}`);
		setGithubOutput('linear_issue_url', issue.url);

		return issue;
	} catch (error) {
		console.warn(
			`⚠️ Linear issue creation failed; checklist Sheet was still created: ${getErrorMessage(error)}`,
		);
	}

	return null;
}

/**
 * @returns {Promise<void>}
 */
async function main() {
	if (!GH_REPO_ROOT) {
		throw new Error('❌ GITHUB_REPO_ROOT is not defined in .env');
	}

	if (!SHARED_DRIVE_ID) {
		throw new Error('❌ GOOGLE_DRIVE_ID is not defined in .env');
	}

	const auth = authorize();
	const drive = google.drive({ auth, version: 'v3' });
	const sheets = google.sheets({ auth, version: 'v4' });
	const releaseMetadata = getReleaseMetadata();

	const scenarios = splitScenarios(
		getFeatureFiles(FEATURE_DIR).flatMap(extractManualScenarios),
	);

	const spreadsheetId = await createSheetInSharedDrive(
		drive,
		getSheetTitle(releaseMetadata),
		SHARED_DRIVE_ID,
	);

	if (!spreadsheetId) {
		console.log('❌ Could not create spreadsheet');

		return;
	}

	const sheetUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}`;

	console.log(`✅ Created spreadsheet: ${sheetUrl}`);
	setGithubOutput('sheet_url', sheetUrl);

	await createTabs(sheets, spreadsheetId);

	/**
	 * @type {['mobile', 'web']}
	 */
	const typeKeys = ['mobile', 'web'];

	for (const tab of typeKeys) {
		await writeTab(sheets, spreadsheetId, SHEET_TABS[tab], scenarios[tab]);

		await setupSheetFormatting(
			sheets,
			spreadsheetId,
			SHEET_TABS[tab],
			scenarios[tab].length,
		);
	}

	await deleteDefaultSheet(sheets, spreadsheetId);
	await createLinearIssueIfConfigured(releaseMetadata, sheetUrl);
}

main().catch((error) => {
	console.error('❌ Error:', error);
	process.exit(1);
});
