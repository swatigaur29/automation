/**
 * @typedef {[string, () => import('./artifact-host.types').ArtifactHostAdapter]} ArtifactHostRegistration
 */

import { freeze } from '../../utils/object.utils.js';
import { ARTIFACT_HOST_CONFIG } from './artifact-host.config.js';
import { createBitriseArtifactAdapter } from './bitrise-artifact.adapter.js';

/** @type {ReadonlyArray<ArtifactHostRegistration>} */
export const ARTIFACT_HOST_REGISTRY = freeze([
	['bitrise', () => createBitriseArtifactAdapter(ARTIFACT_HOST_CONFIG)],
]);
