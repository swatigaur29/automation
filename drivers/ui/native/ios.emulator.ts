import { execFile, spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

type StartRecordingOptions = {
	filePath: string;
	udid?: string;
};

type SimulatorRecording = {
	stop: () => Promise<void>;
};

type BootedSimulator = {
	name: string;
	udid: string;
};

export function startSimulatorRecording({
	filePath,
	udid = 'booted',
}: StartRecordingOptions): SimulatorRecording {
	try {
		mkdirSync(dirname(filePath), { recursive: true });
	} catch (error) {
		console.warn('Could not create simulator video directory', error);
	}

	const targetArgs = [
		'simctl',
		'io',
		udid,
		'recordVideo',
		'--codec=h264',
		filePath,
	];

	let stopped = false;

	const child = spawn('xcrun', targetArgs, {
		detached: false,
		stdio: 'ignore',
	});

	child.once('error', (error) => {
		console.warn('xcrun simctl recordVideo failed', error);
	});

	const stop = async () => {
		if (stopped) return;
		stopped = true;

		if (child.exitCode !== null) return;
		if (child.signalCode) return;
		if (child.killed) return;

		try {
			child.kill('SIGINT');
			await once(child, 'close');
		} catch (error) {
			console.warn('Failed to stop simulator recording', error);
		}
	};

	return { stop };
}

async function listBootedSimulators(): Promise<BootedSimulator[]> {
	try {
		const { stdout } = await execFileAsync('xcrun', [
			'simctl',
			'list',
			'devices',
			'--json',
		]);

		type RawDevice = { name?: string; state?: string; udid?: string };
		const parsed = JSON.parse(stdout) as {
			devices?: Record<string, RawDevice[]>;
		};

		const devices = parsed.devices ?? {};
		const booted: BootedSimulator[] = [];

		for (const entries of Object.values(devices)) {
			for (const device of entries ?? []) {
				if (device?.state === 'Booted' && device.name && device.udid) {
					booted.push({ name: device.name, udid: device.udid });
				}
			}
		}

		return booted;
	} catch (error) {
		console.warn('Failed to list simulators via simctl', error);
		return [];
	}
}

export async function findBootedSimulator(): Promise<BootedSimulator | null> {
	const booted = await listBootedSimulators();
	return booted[0] ?? null;
}

export async function shutdownSimulator(udid: string): Promise<void> {
	if (!udid) return;

	const bootedSimulators = await listBootedSimulators();
	const isBooted = bootedSimulators.some(
		(simulator) => simulator.udid.toLowerCase() === udid.toLowerCase(),
	);

	if (!isBooted) return;

	try {
		await execFileAsync('xcrun', ['simctl', 'shutdown', udid]);
	} catch (error) {
		console.warn(`Failed to shutdown simulator '${udid}'.`, error);
	}
}
