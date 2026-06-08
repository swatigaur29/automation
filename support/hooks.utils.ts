import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, extname, resolve as resolvePath } from 'node:path';
import { type ITestCaseHookParameter, Status } from '@cucumber/cucumber';
import { parameter } from 'allure-js-commons';
import type {
	DriverAdapter,
	VideoRecordingResult,
} from '../drivers/ui/ui.adapter';
import { type Platform, RUNTIME } from './config/runtime.config';

export async function annotateReport(platform: Platform): Promise<void> {
	try {
		await parameter('platform', platform);

		if (platform === 'web') {
			await parameter('browser', RUNTIME.browser);
			await parameter('webFormFactor', RUNTIME.webFormFactor);
			return;
		}

		if (!RUNTIME.device) return;

		await parameter('device', RUNTIME.device);
	} catch (error) {
		console.warn('Could not annotate Allure parameters', error);
	}
}

function slugify(value: string): string {
	const maxLength = 120;

	return value
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, maxLength);
}

function buildVideoPath(platform: Platform, scenarioName: string): string {
	const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
	const slug = slugify(scenarioName || 'scenario');
	const platformFolder = platform === 'native' ? platform : 'web';

	return resolvePath(
		'reports',
		'videos',
		platformFolder,
		`${timestamp}-${slug}.mp4`,
	);
}

export async function startVideoRecording(
	platform: Platform,
	adapter: DriverAdapter,
	scenario: ITestCaseHookParameter,
): Promise<string | undefined> {
	if (!RUNTIME.recordVideo) return undefined;
	if (typeof adapter?.startVideoRecording !== 'function') return undefined;
	if (!scenario?.pickle?.name) return undefined;

	const videoPath = buildVideoPath(platform, scenario.pickle.name);

	try {
		await mkdir(dirname(videoPath), { recursive: true });
	} catch (error) {
		console.warn(
			`Could not prepare directory for recorded video '${videoPath}'`,
			error,
		);

		return undefined;
	}

	try {
		await adapter.startVideoRecording({ filePath: videoPath });
	} catch (error) {
		console.warn('Could not start video recording', error);
	}

	return videoPath;
}

function inferMimeType(path: string, fallback = 'video/mp4'): string {
	const ext = extname(path).toLowerCase();

	switch (ext) {
		case '.webm':
			return 'video/webm';
		default:
			return fallback;
	}
}

async function loadVideoBuffer(
	result: VideoRecordingResult | null,
	finalPath: string,
): Promise<Buffer | null> {
	if (result?.buffer) return result.buffer;

	const sourcePath = result?.sourcePath ?? finalPath;

	try {
		return await readFile(sourcePath);
	} catch (error) {
		console.warn(`Could not read recorded video from '${sourcePath}'`, error);
		return null;
	}
}

export async function stopVideoRecording(
	adapter: DriverAdapter,
	videoPath?: string,
): Promise<VideoRecordingResult | null> {
	if (!RUNTIME.recordVideo) return null;
	if (typeof adapter?.stopVideoRecording !== 'function') return null;

	let result: VideoRecordingResult | null = null;

	try {
		result = await adapter.stopVideoRecording();
	} catch (error) {
		console.error('Could not stop video recording', error);
		return null;
	}

	const finalPath = result?.filePath ?? videoPath;

	if (!finalPath) return null;

	await mkdir(dirname(finalPath), { recursive: true });

	const buffer = await loadVideoBuffer(result, finalPath);

	if (!buffer) return null;

	try {
		await writeFile(finalPath, buffer);
	} catch (error) {
		console.warn(`Could not persist recorded video to '${finalPath}'`, error);
	}

	return {
		buffer,
		filePath: finalPath,
		mimeType: result?.mimeType ?? inferMimeType(finalPath),
		sourcePath: result?.sourcePath,
	};
}

export async function getScreenshot(
	adapter: DriverAdapter,
	scenario: ITestCaseHookParameter,
): Promise<Buffer | null> {
	if (scenario.result?.status !== Status.FAILED) return null;
	if (typeof adapter?.screenshot !== 'function') return null;

	try {
		return await adapter.screenshot();
	} catch (error) {
		console.warn('Screenshot capture failed', error);
		return null;
	}
}
