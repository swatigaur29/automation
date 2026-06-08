#!/usr/bin/env node

import { spawn } from 'node:child_process';

/**
 * @typedef {{ args?: string[]; command?: string; shellCommand?: string; }} RunCommandOptions
 */

/**
 * @param {RunCommandOptions} options
 * @returns {Promise<{ code: number | null; signal: NodeJS.Signals | null }>}
 */
function runCommand({ command, args = [], shellCommand }) {
	return new Promise((resolve, reject) => {
		/** @type {import('node:child_process').SpawnOptions} */
		const spawnOptions = {
			env: process.env,
			shell: Boolean(shellCommand),
			stdio: 'inherit',
		};

		/** @type {import('node:child_process').ChildProcess} */
		let child;

		if (shellCommand) {
			// Use three-arg spawn to avoid overload confusion when using a shell command string.
			child = spawn(shellCommand, [], spawnOptions);
		} else if (command) {
			child = spawn(command, args, spawnOptions);
		} else {
			reject(new Error('Invalid command options'));

			return;
		}

		child.on('error', reject);

		child.on(
			'exit',
			/**
			 * @param {number | null} code
			 * @param {NodeJS.Signals | null} signal
			 * @returns {void}
			 */
			(code, signal) => resolve({ code, signal }),
		);
	});
}

/**
 * @param {string[]} args
 * @returns {{args?: string[]; command?: string; shellCommand?: string; error?: string}}
 */
function buildTestCommand(args) {
	if (args.length === 0) {
		return { error: 'Usage: run-with-report [--shell] <command> [args...]' };
	}

	if (args[0] !== '--shell') {
		return { args: args.slice(1), command: args[0] };
	}

	if (args.length < 2) {
		return { error: 'Usage: run-with-report --shell "<command string>"' };
	}

	return { shellCommand: args.slice(1).join(' ') };
}

/**
 * @param {string} errorLabel
 * @param {RunCommandOptions} options
 * @returns {Promise<null | { code: number | null; signal: NodeJS.Signals | null }>}
 */
async function runWithErrorHandling(errorLabel, options) {
	try {
		return await runCommand(options);
	} catch (error) {
		console.error(errorLabel, error);
		process.exitCode = 1;
	}

	return null;
}

/**
 * @param {{ code: number | null; signal: NodeJS.Signals | null } | null} result
 * @returns {boolean} true if a signal was handled or result was null
 */
function killIfSignaled(result) {
	if (!result) return true;
	if (!result.signal) return false;

	process.kill(process.pid, result.signal);

	return true;
}

async function main() {
	const testCommand = buildTestCommand(process.argv.slice(2));

	if (testCommand.error) {
		console.error(testCommand.error);
		process.exitCode = 1;

		return;
	}

	const testResult = await runWithErrorHandling(
		'Failed to execute test command.',
		testCommand,
	);

	if (!testResult) return;

	const reportResult = await runWithErrorHandling(
		'Failed to generate Allure report.',
		{
			args: ['run', 'report:auto'],
			command: 'npm',
		},
	);

	if (!reportResult) return;
	if (killIfSignaled(testResult)) return;

	const testExitCode = testResult.code ?? 0;

	if (testExitCode !== 0) process.exit(testExitCode);
	if (killIfSignaled(reportResult)) return;

	process.exit(reportResult.code ?? 0);
}

main().catch((error) => {
	console.error('Unexpected error in run-with-report.', error);

	process.exit(1);
});
