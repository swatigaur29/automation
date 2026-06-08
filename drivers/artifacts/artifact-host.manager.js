import { env } from 'node:process';
import { BaseManager } from '../common/manager.js';
import { ARTIFACT_HOST_REGISTRY } from './drivers.config.js';

/**
 * @extends {BaseManager<import('./artifact-host.types').ArtifactHostAdapter>}
 */
export class ArtifactHostManager extends BaseManager {
	constructor() {
		super(ARTIFACT_HOST_REGISTRY, {
			cache: false,
		});
	}

	get(name = env.NATIVE_ARTIFACT_HOST) {
		const normalizedName = typeof name === 'string' ? name.trim() : name;

		return super.get(normalizedName || undefined);
	}
}

const artifactHostManagerInstance = new ArtifactHostManager();

export function artifactHostManager() {
	return artifactHostManagerInstance;
}
