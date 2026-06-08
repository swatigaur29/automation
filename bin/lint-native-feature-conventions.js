#!/usr/bin/env node

import { existsSync, readdirSync, readFileSync } from 'node:fs';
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

		if (entry.isFile() && entry.name.endsWith('.feature')) {
			files.push(path);
		}
	}

	return files;
}

for (const file of listFeatureFiles(join(repoRoot, 'features', 'mobile'))) {
	violations.push(
		`${relative(repoRoot, file)}: native app feature files must live under features/native`,
	);
}

for (const file of listFeatureFiles(join(repoRoot, 'features', 'native'))) {
	const content = readFileSync(file, 'utf8');
	const headerTagBlock = content.split(/\r?\nFeature:/u, 1)[0] ?? '';

	if (!/(^|\s)@native(\s|$)/u.test(headerTagBlock)) {
		violations.push(
			`${relative(repoRoot, file)}: native app feature files must include a @native tag`,
		);
	}

	if (/(^|\s)@mobile(\s|$)/u.test(headerTagBlock)) {
		violations.push(
			`${relative(repoRoot, file)}: use @native for native app coverage instead of @mobile`,
		);
	}
}

if (violations.length > 0) {
	console.error('Native feature convention violations found:');

	for (const violation of violations) {
		console.error(`- ${violation}`);
	}

	process.exit(1);
}
