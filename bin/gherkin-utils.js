/**
 * @typedef {{ content: string; type: 'DocString' }} StepArgumentDocString
 * @typedef {{ rows: { cells: { value: string }[] }[]; type: 'DataTable' }} StepArgumentDataTable
 * @typedef {StepArgumentDocString | StepArgumentDataTable} StepArgument
 * @typedef {{ keyword: string; text: string; argument?: StepArgument }} StepNode
 * @typedef {{
 * 	steps?: StepNode[];
 * 	tags?: readonly import('@cucumber/messages').Tag[];
 * 	type?: string;
 * }} StepContainer
 */

/**
 * @param {unknown} subject
 * @return {subject is Object}
 */
export function isObject(subject) {
	if (!subject) return false;

	return typeof subject === 'object';
}

/**
 * @template {string} T
 * @param {unknown} subject
 * @param {T} type
 * @return {subject is { type: T }}
 */
export function hasType(subject, type) {
	if (!isObject(subject)) return false;
	if (!('type' in subject)) return false;

	return subject.type === type;
}

/**
 * @template {string[]} Keys
 * @param {unknown} subject
 * @param {Keys} keys
 * @return {subject is { [key in Keys[number]]: unknown}}
 */
export function hasProperties(subject, ...keys) {
	if (!subject) return false;
	if (typeof subject !== 'object') return false;

	for (const key of keys) {
		if (!(key in subject)) return false;
	}

	return true;
}

/**
 * @param {unknown} subject
 * @returns {subject is { background: import('@cucumber/messages').Background }}
 */
export function isBackground(subject) {
	return hasProperties(subject, 'background');
}

/**
 * @param {unknown} subject
 * @returns {subject is { scenario: import('@cucumber/messages').Scenario }}
 */
export function isScenario(subject) {
	return hasProperties(subject, 'scenario');
}

/**
 * @param {unknown} subject
 * @returns {subject is { steps: unknown[] }}
 */
export function hasSteps(subject) {
	if (!hasProperties(subject, 'steps')) return false;
	if (Array.isArray(subject.steps)) return true;

	return false;
}

/**
 * @template T
 * @param {unknown} subject
 * @param {(value: unknown) => value is T} validator
 * @returns {subject is T[]}
 */
function validateArray(subject, validator) {
	if (!Array.isArray(subject)) return false;

	return subject.every(validator);
}

/**
 * @param {unknown} subject
 * @returns {subject is Required<StepContainer>}
 */
export function isStepContainer(subject) {
	if (!hasProperties(subject, 'tags', 'type')) return false;
	if (!('steps' in subject)) return false;

	return validateArray(subject.steps, isStepNode);
}

/**
 * @param {unknown} subject
 * @returns {subject is StepNode}
 */
export function isStepNode(subject) {
	return hasProperties(subject, 'keyword', 'text');
}
/**
 * @param {unknown} subject
 * @returns {subject is import('@cucumber/messages').Tag}
 */
export function isTag(subject) {
	return hasProperties(subject, 'location', 'id', 'name');
}

/**
 * @param {unknown} subject
 * @returns {subject is { tags: import('@cucumber/messages').Tag[] }}
 */
export function hasTags(subject) {
	if (!hasProperties(subject, 'tags')) return false;

	return validateArray(subject.tags, isTag);
}
