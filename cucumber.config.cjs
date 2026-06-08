// @ts-nocheck — loads TS via tsx; not type-checked as part of app TS graph.
require('dotenv/config');
require('tsx/cjs');
const { RUNTIME } = require('./support/config/runtime.config.ts');

const PARALLEL_CI = 6;
const PARALLEL_LOCAL = 2;
const REPORTS_DIR = process.env.ALLURE_RESULTS_DIR ?? 'reports/results';

const isNative = RUNTIME.platform === 'native';

const PARALLEL_NATIVE = process.env.NATIVE_PARALLEL || 1;

function getParallel() {
	if (isNative) return PARALLEL_NATIVE;
	return process.env.CI ? PARALLEL_CI : PARALLEL_LOCAL;
}

module.exports = {
	default: {
		format: [
			'progress',
			`allure-cucumberjs/reporter:${REPORTS_DIR}/allure.out`,
			`json:${REPORTS_DIR}/cucumber-report.json`,
		],
		formatOptions: {
			resultsDir: REPORTS_DIR,
		},
		parallel: getParallel(),
		require: ['steps/**/*.steps.ts', 'support/**/*.ts'],
		requireModule: ['dotenv/config', 'tsx/cjs'],
		strict: true,
	},
};
