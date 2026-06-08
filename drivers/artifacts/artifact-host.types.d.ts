export type PlatformName = 'Android' | 'iOS';

export type IosTarget = 'device' | 'simulator';

export interface ArtifactHostFactoryOptions {
	desiredVersion?: string | null;
	downloadRoot: string;
	iosTarget?: IosTarget | null;
	platform: PlatformName;
}

export interface ArtifactHostAdapter {
	buildEnvExports(payload: {
		artifactMeta: Record<string, unknown>;
		binaryPath: string;
	}): Map<string, string>;

	ensureArtifactDownloaded(selection: {
		artifact: unknown;
		build: unknown;
	}): Promise<{ artifactMeta: Record<string, unknown>; path: string }>;

	prepareBinaryForTarget(params: { binaryPath: string }): Promise<string>;
	resolveArtifact(): Promise<{ artifact: unknown; build: unknown }>;
}

export type ArtifactHostFactory = (
	options: ArtifactHostFactoryOptions,
) => ArtifactHostAdapter;
