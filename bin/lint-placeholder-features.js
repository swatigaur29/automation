#!/usr/bin/env node

import { existsSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';

const repoRoot = process.cwd();
const violations = [];

/**
 * @param {string} root
 * @returns {string[]}
 */
function listFeatureFiles(root) {
	if (!existsSync(root)) return [];

	const files = [];
	const entries = readdirSync(root, { withFileTypes: true });

	for (const entry of entries) {
		const path = join(root, entry.name);

		if (entry.isDirectory()) {
			files.push(...listFeatureFiles(path));
			continue;
		}

		if (entry.isFile() && entry.name === 'test.feature') {
			files.push(path);
		}
	}

	return files;
}

for (const file of listFeatureFiles(join(repoRoot, 'features'))) {
	violations.push(relative(repoRoot, file));
}

if (violations.length > 0) {
	violations.sort((a, b) => a.localeCompare(b));
	console.error('Placeholder feature files are not allowed:');

	for (const violation of violations) {
		console.error(`- ${violation}`);
	}

	process.exit(1);
}
