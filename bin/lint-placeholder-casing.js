#!/usr/bin/env node

import { promises as fs } from 'node:fs';
import { basename, join } from 'node:path';

const bold = '\x1b[1m';
const dim = '\x1b[2m';
const red = '\x1b[31m';
const green = '\x1b[32m';
const reset = '\x1b[0m';
const snakeCaseRegex = /^[a-z][a-z0-9_]*$/;

/**
 * @typedef {{ fixMode: boolean, paths: string[] }} ParsedArgs
 * @typedef {{ nextLine: string, printedHeader: boolean, violations: number }} LineCheckResult
 */

/**
 * @param {string} value
 * @returns {string}
 */
function toSnakeCase(value) {
	return value
		.replace(/([a-z0-9])([A-Z])/g, '$1_$2')
		.replace(/([A-Z])([A-Z][a-z])/g, '$1_$2')
		.replace(/[\s_.:-]+/g, '_')
		.toLowerCase();
}

function printUsage() {
	console.log(
		`Usage: ${basename(process.argv[1] ?? 'lint-placeholder-casing.js')} [--fix] <path|file> [...]`,
	);
}

/**
 * @param {string[]} rawArgs
 * @returns {ParsedArgs}
 */
function parseArgs(rawArgs) {
	let fixMode = false;
	const paths = [];

	for (const arg of rawArgs) {
		if (arg === '--fix') {
			fixMode = true;

			continue;
		}

		if (arg === '--help') {
			printUsage();
			process.exit(0);
		}

		paths.push(arg);
	}

	return { fixMode, paths };
}

/**
 * @param {import('node:fs').Dirent} entry
 * @returns {boolean}
 */
function shouldSkipDirectory(entry) {
	return ['.agent-dispatch', '.git', '.vale', 'node_modules', 'tmp'].includes(
		entry.name,
	);
}

/**
 * @param {import('node:fs').Dirent} entry
 * @param {string} fullPath
 * @returns {boolean}
 */
function isFeatureFile(entry, fullPath) {
	return entry.isFile() && fullPath.endsWith('.feature');
}

/**
 * @param {string} dir
 * @param {string[]} files
 * @returns {Promise<void>}
 */
async function collectFeatureFilesFromDirectory(dir, files) {
	const entries = await fs.readdir(dir, { withFileTypes: true });

	for (const entry of entries) {
		if (entry.isDirectory() && shouldSkipDirectory(entry)) continue;

		const fullPath = join(dir, entry.name);

		if (entry.isDirectory()) {
			await collectFeatureFilesFromDirectory(fullPath, files);

			continue;
		}

		if (isFeatureFile(entry, fullPath)) files.push(fullPath);
	}
}

/**
 * @param {string[]} pathsToCheck
 * @returns {Promise<string[]>}
 */
async function collectFiles(pathsToCheck) {
	const files = [];

	for (const targetPath of pathsToCheck) {
		const stat = await fs.stat(targetPath).catch(() => null);

		if (!stat) continue;

		if (stat.isDirectory()) {
			await collectFeatureFilesFromDirectory(targetPath, files);

			continue;
		}

		if (stat.isFile() && targetPath.endsWith('.feature')) {
			files.push(targetPath);
		}
	}

	return files;
}

/**
 * @param {string} line
 * @returns {string[]}
 */
function getPlaceholderMatches(line) {
	return [...line.matchAll(/<[^>]+>/g)].map((match) => match[0]);
}

/**
 * @param {string} source
 * @param {string} target
 * @param {string} replacement
 * @returns {string}
 */
function replaceAllLiteral(source, target, replacement) {
	if (target.length === 0) return source;

	return source.split(target).join(replacement);
}

/**
 * @param {number} lineNum
 * @param {string} foundPlaceholder
 * @param {string} suggestedPlaceholder
 * @returns {void}
 */
function logViolation(lineNum, foundPlaceholder, suggestedPlaceholder) {
	console.log(
		`    ${dim}${lineNum}${reset}\t${bold}${red}${foundPlaceholder}${reset} is not snake cased, consider ${bold}${green}${suggestedPlaceholder}${reset} instead.`,
	);
}

/**
 * @param {string} file
 * @param {string} line
 * @param {number} lineNum
 * @param {boolean} headerPrinted
 * @param {boolean} fixMode
 * @returns {LineCheckResult}
 */
function checkLine(file, line, lineNum, headerPrinted, fixMode) {
	const matches = getPlaceholderMatches(line);
	let nextLine = line;
	let printedHeader = headerPrinted;
	let violations = 0;

	for (const match of matches) {
		const placeholder = match.slice(1, -1);

		if (snakeCaseRegex.test(placeholder)) continue;

		if (!printedHeader) {
			console.log(`${bold}${file}${reset}`);
			printedHeader = true;
		}

		const snakeCased = `<${toSnakeCase(placeholder)}>`;
		logViolation(lineNum, match, snakeCased);
		violations += 1;

		if (fixMode) {
			nextLine = replaceAllLiteral(nextLine, match, snakeCased);
		}
	}

	return { nextLine, printedHeader, violations };
}

/**
 * @param {string} file
 * @param {boolean} fixMode
 * @returns {Promise<number>}
 */
async function lintFile(file, fixMode) {
	const content = await fs.readFile(file, 'utf8');
	const lines = content.split(/\r?\n/);
	const fixedLines = [];
	let lineViolations = 0;
	let printedHeader = false;

	for (let index = 0; index < lines.length; index += 1) {
		const lineNum = index + 1;
		const line = lines[index] ?? '';
		const result = checkLine(file, line, lineNum, printedHeader, fixMode);

		printedHeader = result.printedHeader;
		lineViolations += result.violations;

		if (fixMode) fixedLines.push(result.nextLine);
	}

	if (fixMode) await fs.writeFile(file, fixedLines.join('\n'), 'utf8');
	if (lineViolations > 0) console.log('');

	return lineViolations;
}

async function main() {
	const { fixMode, paths } = parseArgs(process.argv.slice(2));
	const files = await collectFiles(paths);

	if (files.length === 0) {
		console.log('No .feature files to check.');

		process.exit(0);
	}

	let totalViolations = 0;

	for (const file of files) {
		totalViolations += await lintFile(file, fixMode);
	}

	if (totalViolations === 0) {
		console.log('All placeholders use snake_case.');

		process.exit(0);
	}

	if (fixMode) console.log('Some files were auto-fixed.');
	else console.log('Placeholder casing check failed.');

	process.exit(1);
}

await main();
