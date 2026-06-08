declare module 'gherkin-parse' {
	import type { GherkinDocument } from '@cucumber/messages';

	export function convertFeatureFileToJSON(
		featureFilePath: string,
	): GherkinDocument;

	export function convertJSONToFeatureFile(jsonObject: GherkinDocument): string;
}
