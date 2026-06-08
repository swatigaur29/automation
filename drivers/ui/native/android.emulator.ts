import { execFile } from 'node:child_process';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import { ANDROID_EMULATOR } from './emulator.config';

const execFileAsync = promisify(execFile);

function resolveAdbCandidates(): string[] {
	const candidates = new Set<string>();

	if (ANDROID_EMULATOR.executable) {
		candidates.add(ANDROID_EMULATOR.executable);
	}

	candidates.add('adb');

	const sdkRoots = [ANDROID_EMULATOR.root, ANDROID_EMULATOR.home].filter(
		(value): value is string => value.length > 0,
	);

	for (const root of sdkRoots) {
		candidates.add(resolve(root, 'platform-tools', 'adb'));
	}

	return Array.from(candidates);
}

export async function execAdb(
	args: readonly string[],
): Promise<{ stdout: string; stderr: string } | null> {
	const candidates = resolveAdbCandidates();

	for (const candidate of candidates) {
		try {
			return await execFileAsync(candidate, args as string[]);
		} catch (error) {
			if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
				continue;
			}

			throw error;
		}
	}

	return null;
}

export async function killEmulator(udid: string): Promise<void> {
	if (!udid) return;

	try {
		const result = await execAdb(['-s', udid, 'emu', 'kill']);

		if (!result) {
			console.warn(
				`Could not stop emulator '${udid}' because no adb executable was found.`,
			);
		}
	} catch (error) {
		console.warn(`Failed to stop emulator '${udid}'.`, error);
	}
}
