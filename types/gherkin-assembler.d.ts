declare module 'gherkin-assembler' {
	import type { GherkinDocument } from '@cucumber/messages';

	// Most libs expose an AST shape distinct from GherkinDocument.
	// If needed, tighten this later.
	export type AssemblerAst = unknown;

	export function objectToAST(doc: GherkinDocument): AssemblerAst;
	export function format(ast: AssemblerAst): string;
}
