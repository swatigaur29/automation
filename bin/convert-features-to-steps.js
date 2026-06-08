import { mkdir, readdir, stat, writeFile } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { convertFeatureFileToJSON } from 'gherkin-parse';
import {
	hasProperties,
	hasTags as hasTagsGuard,
	hasType,
	isBackground,
	isScenario,
	isStepContainer,
} from './gherkin-utils.js';

/**
 * @typedef {'Given' | 'When' | 'Then'} StepKeyword
 * @typedef {'none' | 'docString' | 'dataTable'} ArgumentKind
 *
 * @typedef {{ content: string; type: 'DocString' }} StepArgumentDocString
 * @typedef {{ rows: { cells: { value: string }[] }[]; type: 'DataTable' }} StepArgumentDataTable
 * @typedef {StepArgumentDocString | StepArgumentDataTable} StepArgument
 * @typedef {{ keyword: string; text: string; argument?: StepArgument }} StepNode
 * @typedef {{
 * 	type?: string;
 * 	steps?: StepNode[];
 * 	tags?: readonly import('@cucumber/messages').Tag[];
 * }} StepContainer
 * @typedef {import('@cucumber/messages').GherkinDocument} FeatureDocument
 * @typedef {{ argument: ArgumentKind; keyword: StepKeyword; text: string; }} StepDefinitionInfo
 * @typedef {{ info: StepDefinitionInfo; order: number }} StepDefinitionEntry
 * @typedef {`${StepKeyword}|${string}|${ArgumentKind}`} CollectedStepKey
 * @typedef {Object} FeatureStepCollectionOptions
 * @property {import('@cucumber/messages').Feature} feature
 * @property {readonly import('@cucumber/messages').Tag[]} featureTags
 * @property {Map<CollectedStepKey, StepDefinitionEntry>} stepMap
 * @property {{ value: number }} orderRef
 */

/**
 * @param {string} raw
 * @param {StepKeyword | undefined} previous
 * @returns {StepKeyword}
 */
function resolveKeyword(raw, previous) {
	const normalized = raw.trim().toLowerCase();

	switch (normalized) {
		case 'given':
			return 'Given';
		case 'when':
			return 'When';
		case 'then':
			return 'Then';
		default:
			return previous ?? 'Given';
	}
}

/**
 * @param {string} root
 * @returns {Promise<string[]>}
 */
async function listFeatureFiles(root) {
	/** @type {string[]} */
	const results = [];

	/**
	 * @param {string} dir
	 */
	async function walk(dir) {
		const entries = await readdir(dir, { withFileTypes: true });

		for (const entry of entries) {
			const entryPath = join(dir, entry.name);

			if (entry.isDirectory()) {
				await walk(entryPath);

				continue;
			}

			if (entry.isFile() && entry.name.endsWith('.feature')) {
				results.push(entryPath);
			}
		}
	}

	await walk(root);

	return results;
}

/**
 * @param {string} value
 * @returns {string}
 */
function toCamelCase(value) {
	const cleaned = value.trim().replace(/[^a-zA-Z0-9]+/g, ' ');
	const parts = cleaned.split(' ').filter(Boolean);

	if (parts.length === 0) return '';

	const [first, ...rest] = parts;
	const head = first?.toLowerCase();

	const tail = rest.map(
		(segment) =>
			segment.charAt(0).toUpperCase() + segment.slice(1).toLowerCase(),
	);

	return [head, ...tail].join('');
}

/**
 * @param {string} text
 * @returns {{ expression: string; parameterNames: string[] }}
 */
function buildExpression(text) {
	const usedNames = new Set();
	/** @type {string[]} */
	const parameterNames = [];
	let placeholderIndex = 0;

	const replaced = text.replace(/<([^>]+)>/g, (_match, rawName) => {
		const baseName = toCamelCase(rawName) || `arg${placeholderIndex + 1}`;
		placeholderIndex += 1;

		let candidate = baseName;
		let suffix = 2;

		while (usedNames.has(candidate)) {
			candidate = `${baseName}${suffix}`;
			suffix += 1;
		}

		usedNames.add(candidate);
		parameterNames.push(candidate);

		return '{string}';
	});

	const expression = replaced.replace(/\\/g, '\\\\').replace(/'/g, "\\'");

	return {
		expression,
		parameterNames,
	};
}

/**
 * @param {StepNode} step
 * @returns {ArgumentKind}
 */
function getArgumentKind(step) {
	if (!step.argument) return 'none';

	switch (step.argument.type) {
		case 'DocString':
			return 'docString';
		case 'DataTable':
			return 'dataTable';
	}

	return 'none';
}

/**
 * @param {string} path
 * @returns {Promise<void>}
 */
async function ensureDirectory(path) {
	const directory = dirname(path);

	await mkdir(directory, { recursive: true });
}

/**
 * @param {Map<CollectedStepKey, StepDefinitionEntry>} stepMap
 * @param {StepNode} step
 * @param {StepKeyword} keyword
 * @param {{ value: number }} orderRef
 * @returns {void}
 */
function recordStep(stepMap, step, keyword, orderRef) {
	const argument = getArgumentKind(step);

	/** @type {CollectedStepKey} */
	const key = `${keyword}|${step.text}|${argument}`;

	const entry = stepMap.get(key);

	if (entry) return;

	stepMap.set(key, {
		info: {
			argument,
			keyword,
			text: step.text,
		},
		order: orderRef.value,
	});

	orderRef.value += 1;
}

/**
 * @param {unknown} value
 * @returns {value is StepContainer}
 */
// using hasStepsGuard from gherkin-utils.js

/**
 * Extract background node from a FeatureChild-like wrapper
 * @param {unknown} child
 * @returns {StepContainer | undefined}
 */
function getChildBackground(child) {
	if (isBackground(child)) {
		const background = child.background;

		return isStepContainer(background) ? background : undefined;
	}

	// Fallback: parser returns the Background node directly
	if (hasType(child, 'Background') && isStepContainer(child)) return child;

	return undefined;
}

/**
 * Extract scenario node from a FeatureChild-like wrapper
 * @param {unknown} child
 * @returns {StepContainer | undefined}
 */
function getChildScenario(child) {
	if (isScenario(child)) {
		const container = child.scenario;

		return isStepContainer(container) ? container : undefined;
	}

	if (!isStepContainer(child)) return undefined;

	if (hasType(child, 'Scenario') || hasType(child, 'ScenarioOutline')) {
		return child;
	}

	return undefined;
}

/**
 * Extract Rule node from a FeatureChild-like wrapper
 * @param {unknown} child
 * @returns {{ rule: unknown, type: 'Rule' } | undefined}
 */
function getChildRule(child) {
	if (!hasProperties(child, 'rule')) return undefined;

	return hasType(child, 'Rule') ? child : undefined;
}

/**
 * @param {unknown} value
 * @returns {readonly import('@cucumber/messages').Tag[]}
 */
function getTags(value) {
	return hasTagsGuard(value) ? value.tags : [];
}

/**
 * @param {unknown} node
 * @param {Map<CollectedStepKey, StepDefinitionEntry>} stepMap
 * @param {{ value: number }} orderRef
 * @returns {void}
 */
function collectStepsFromNode(node, stepMap, orderRef) {
	if (!isStepContainer(node)) return;

	/** @type {StepKeyword | undefined} */
	let previous;

	for (const step of node.steps ?? []) {
		const keyword = resolveKeyword(step.keyword, previous);
		recordStep(stepMap, step, keyword, orderRef);
		previous = keyword;
	}
}

/**
 * @param {Iterable<StepContainer>} containers
 * @param {Map<CollectedStepKey, StepDefinitionEntry>} stepMap
 * @param {{ value: number }} orderRef
 * @returns {void}
 */
function addContainers(containers, stepMap, orderRef) {
	for (const container of containers) {
		collectStepsFromNode(container, stepMap, orderRef);
	}
}

/**
 * @param {import('@cucumber/messages').Feature} feature
 * @returns {boolean}
 */
function shouldSkipFeature(feature) {
	return hasManualTag(feature.tags);
}

/**
 * @param {{ feature: import('@cucumber/messages').Feature; stepMap: Map<CollectedStepKey, StepDefinitionEntry>; orderRef: { value: number } }} options
 * @returns {void}
 */
function addGlobalBackgrounds({ feature, stepMap, orderRef }) {
	/** @type {StepContainer[]} */
	const backgrounds = [];

	for (const child of feature.children ?? []) {
		const background = getChildBackground(child);

		if (background) backgrounds.push(background);
	}
	addContainers(backgrounds, stepMap, orderRef);
}

/**
 * @param {FeatureStepCollectionOptions} options
 * @returns {StepContainer[]}
 */
function getIncludedFeatureScenarios({
	feature,
	featureTags,
	stepMap,
	orderRef,
}) {
	const included = [];

	for (const child of feature.children ?? []) {
		const scenario = getChildScenario(child);

		if (!scenario) continue;

		if (
			shouldIncludeScenario({ featureTags, scenarioTags: getTags(scenario) })
		) {
			included.push(scenario);
		}
	}

	addContainers(included, stepMap, orderRef);

	return included;
}

/**
 * @param {FeatureStepCollectionOptions} options
 * @returns {{ backgrounds: StepContainer[]; scenarios: StepContainer[] }[]}
 */
function getIncludedRuleEntries({ feature, featureTags, stepMap, orderRef }) {
	const entries = [];

	for (const child of feature.children ?? []) {
		const rule = getChildRule(child);

		if (!rule) continue;

		const ruleTags = getTags(rule);
		const ruleBackgrounds = collectRuleBackgrounds(rule);
		const ruleScenarios = filterRuleScenarios(rule, featureTags, ruleTags);

		if (ruleScenarios.length === 0) continue;

		addRuleSteps({
			backgrounds: ruleBackgrounds,
			orderRef,
			scenarios: ruleScenarios,
			stepMap,
		});

		entries.push({ backgrounds: ruleBackgrounds, scenarios: ruleScenarios });
	}

	return entries;
}

/**
 * @param {unknown} rule
 * @returns {StepContainer[]}
 */
function collectRuleBackgrounds(rule) {
	/** @type {StepContainer[]} */
	const backgrounds = [];

	for (const child of getChildren(rule)) {
		const background = getChildBackground(child);

		if (background) backgrounds.push(background);
	}

	return backgrounds;
}

/**
 * @param {unknown} rule
 * @param {readonly import('@cucumber/messages').Tag[]} featureTags
 * @param {readonly import('@cucumber/messages').Tag[]} ruleTags
 * @returns {StepContainer[]}
 */
function filterRuleScenarios(rule, featureTags, ruleTags) {
	/** @type {StepContainer[]} */
	const scenarios = [];

	for (const child of getChildren(rule)) {
		const scenario = getChildScenario(child);

		if (!scenario) continue;

		if (
			shouldIncludeScenario({
				featureTags,
				ruleTags,
				scenarioTags: getTags(scenario),
			})
		) {
			scenarios.push(scenario);
		}
	}

	return scenarios;
}

/**
 * @param {unknown} value
 * @returns {unknown[]}
 */
function getChildren(value) {
	if (!hasProperties(value, 'children')) return [];

	return Array.isArray(value.children) ? value.children : [];
}

/**
 * @param {{ backgrounds: StepContainer[]; scenarios: StepContainer[]; stepMap: Map<CollectedStepKey, StepDefinitionEntry>; orderRef: { value: number } }} options
 * @returns {void}
 */
function addRuleSteps({ backgrounds, scenarios, stepMap, orderRef }) {
	addContainers(backgrounds, stepMap, orderRef);
	addContainers(scenarios, stepMap, orderRef);
}

/**
 * @param {string[]} featureFiles
 * @returns {{ featurePath: string; steps: StepDefinitionInfo[] }[]}
 */
function collectStepInfosByFeature(featureFiles) {
	/** @type {{ featurePath: string; steps: StepDefinitionInfo[] }[]} */
	const results = [];

	for (const filePath of featureFiles) {
		const document = convertFeatureFileToJSON(filePath);
		const feature = document.feature;

		if (!feature || shouldSkipFeature(feature)) continue;

		const stepMap = new Map();
		const orderRef = { value: 0 };
		const featureTags = feature.tags ?? [];

		const testCase = { feature, featureTags, orderRef, stepMap };

		addGlobalBackgrounds(testCase);

		const includedScenarios = getIncludedFeatureScenarios(testCase);

		const includedRules = getIncludedRuleEntries(testCase);

		if (
			includedScenarios.length === 0 &&
			includedRules.every((entry) => entry.scenarios.length === 0)
		) {
			continue;
		}

		const steps = [...stepMap.values()]
			.sort((a, b) => a.order - b.order)
			.map((entry) => entry.info);

		results.push({ featurePath: filePath, steps });
	}

	return results;
}

/**
 * @param {StepDefinitionInfo[]} stepInfos
 * @returns {string[]}
 */
function buildImportTokens(stepInfos) {
	const keywordSet = new Set(stepInfos.map((info) => info.keyword));

	/** @type {StepKeyword[]} */
	const keywordOrder = ['Given', 'Then', 'When'];

	/** @type {string[]} */
	const tokens = [];

	if (stepInfos.some((info) => info.argument === 'dataTable')) {
		tokens.push('type DataTable');
	}

	tokens.push(...keywordOrder.filter((keyword) => keywordSet.has(keyword)));

	return tokens;
}

/**
 * @param {StepDefinitionInfo} info
 * @returns {string}
 */
function renderStepDefinition(info) {
	const { expression, parameterNames } = buildExpression(info.text);
	const formattedNames = parameterNames.map((name) => `_${name}`);
	const parameterSignatures = formattedNames.map((name) => `${name}: string`);

	if (info.argument === 'docString') {
		parameterSignatures.push('_docString: string');
	}

	if (info.argument === 'dataTable') {
		parameterSignatures.push('_table: DataTable');
	}

	const signature = parameterSignatures.join(', ');
	const snippet = [];

	if (expression.includes('${')) {
		snippet.push(
			'// biome-ignore lint/suspicious/noTemplateCurlyInString: allow literal Cucumber parameter placeholder',
		);
	}

	const handler =
		signature.length > 0
			? `${info.keyword}('${expression}', function (${signature}) {`
			: `${info.keyword}('${expression}', function () {`;

	snippet.push(handler);

	snippet.push(
		'\t// TODO: implement step logic using the shared World context',
	);

	snippet.push("\tthrow new Error('Not implemented yet.');");
	snippet.push('});');

	return snippet.join('\n');
}

/**
 * @param {string} relativeFeaturePath
 * @param {StepDefinitionInfo[]} stepInfos
 * @returns {string}
 */
function renderStepFile(relativeFeaturePath, stepInfos) {
	const importTokens = buildImportTokens(stepInfos);

	const importLine =
		importTokens.length > 0
			? `import { ${importTokens.join(', ')} } from '@cucumber/cucumber';\n`
			: '';

	const headerLines = [
		'/**',
		` * @see {@link features/${relativeFeaturePath}}`,
		' */\n',
	];

	const definitions = stepInfos.map(renderStepDefinition);

	return [
		...headerLines,
		importLine,
		importLine ? '' : '',
		definitions.join('\n\n'),
		'',
	]
		.filter((section, index, arr) => {
			if (section !== '') return true;

			const prev = index > 0 ? (arr?.[index - 1] ?? '') : '';

			return prev && prev !== '';
		})
		.join('\n');
}

/**
 * @returns {Promise<void>}
 */
async function main() {
	const repoRoot = resolve('.');
	const inputTargets = process.argv.slice(2);

	const requestedTargets =
		inputTargets.length > 0 ? inputTargets : ['features'];

	const featureFiles = await gatherFeatureFiles(requestedTargets, repoRoot);

	if (featureFiles.length === 0) {
		console.info('No feature files found to process.');

		return;
	}

	const perFeature = collectStepInfosByFeature(featureFiles);

	for (const { featurePath, steps } of perFeature) {
		if (steps.length === 0) continue;

		const relativeFeaturePath = relative(
			join(repoRoot, 'features'),
			featurePath,
		);

		const outputPath = determineTargetPath({
			relativeFeaturePath,
			repoRoot,
		});

		const fileContents = renderStepFile(relativeFeaturePath, steps);

		if (!(await shouldOverwriteFile(outputPath, repoRoot))) {
			continue;
		}

		await ensureDirectory(outputPath);
		await writeFile(outputPath, fileContents, 'utf8');

		console.info(
			`Generated ${steps.length} step stub(s) for ${relativeFeaturePath} -> ${relative(
				repoRoot,
				outputPath,
			)}.`,
		);
	}
}

main().catch((error) => {
	console.error(error);
	process.exitCode = 1;
});

/**
 * @param {string} input
 * @returns {string}
 */
function mapPlatformSegment(input) {
	return input;
}

/**
 * @param {{ repoRoot: string; relativeFeaturePath: string }} options
 * @returns {string}
 */
function determineTargetPath({ repoRoot, relativeFeaturePath }) {
	const segments = relativeFeaturePath.split(/[\\/]+/).map(mapPlatformSegment);
	const resolved = segments.join('/').replace(/\.feature$/u, '.steps.ts');

	return join(repoRoot, 'steps', resolved);
}

/**
 * @param {string} filePath
 * @param {string} repoRoot
 * @returns {Promise<boolean>}
 */
async function shouldOverwriteFile(filePath, repoRoot) {
	try {
		await stat(filePath);
		console.info(
			`Skipped ${relative(repoRoot, filePath)} (file exists; not overwriting).`,
		);

		return false;
	} catch (error) {
		if (!isErrnoException(error) || error.code !== 'ENOENT') throw error;
	}

	// Only write when the file does not exist yet
	return true;
}

/**
 * @param {string[]} targets
 * @param {string} repoRoot
 * @returns {Promise<string[]>}
 */
async function gatherFeatureFiles(targets, repoRoot) {
	const featureRoot = join(repoRoot, 'features');
	const files = new Set();

	for (const target of targets) {
		const absolute = resolve(repoRoot, target);
		await collectTargetFeatures(absolute, featureRoot, files);
	}

	return [...files];
}

/**
 * @param {string} absolutePath
 * @param {string} featureRoot
 * @param {Set<string>} collector
 * @returns {Promise<void>}
 */
async function collectTargetFeatures(absolutePath, featureRoot, collector) {
	try {
		const stats = await stat(absolutePath);

		if (stats.isDirectory()) {
			const entries = await listFeatureFiles(absolutePath);

			for (const entry of entries) {
				if (!entry.startsWith(featureRoot)) {
					console.warn(`Skipping ${entry} (outside features directory).`);
					continue;
				}

				collector.add(entry);
			}

			return;
		}

		if (stats.isFile() && absolutePath.endsWith('.feature')) {
			if (!absolutePath.startsWith(featureRoot)) {
				console.warn(`Skipping ${absolutePath} (outside features directory).`);
				return;
			}

			collector.add(absolutePath);

			return;
		}

		console.warn(`Skipping ${absolutePath} (not a feature file or directory).`);
	} catch (error) {
		if (isErrnoException(error) && error.code === 'ENOENT') {
			console.warn(`Skipping ${absolutePath} (path not found).`);

			return;
		}

		throw error;
	}
}

/**
 * @param {readonly import('@cucumber/messages').Tag[] | undefined} tags
 * @returns {boolean}
 */
function hasManualTag(tags) {
	return Array.isArray(tags) && tags.some((tag) => tag.name === '@manual');
}

/**
 * @param {{
 * 	featureTags?: readonly import('@cucumber/messages').Tag[];
 * 	ruleTags?: readonly import('@cucumber/messages').Tag[];
 * 	scenarioTags?: readonly import('@cucumber/messages').Tag[];
 * }} [options]
 * @returns {boolean}
 */
function shouldIncludeScenario({ featureTags, ruleTags, scenarioTags } = {}) {
	if (hasManualTag(featureTags)) return false;
	if (hasManualTag(ruleTags)) return false;

	return !hasManualTag(scenarioTags);
}

/**
 * @param {unknown} value
 * @returns {value is NodeJS.ErrnoException}
 */
function isErrnoException(value) {
	if (!value) return false;
	if (typeof value !== 'object') return false;

	return 'code' in value;
}
