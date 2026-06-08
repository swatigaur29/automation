/** @type {import("prettier").Config} */
const config = {
	overrides: [
		{
			files: ['bin/**'],
			options: { parser: 'sh' },
		},
		{
			files: ['*.yaml', '*.yml'],
			options: {
				useTabs: false,
			},
		},
	],
	plugins: [
		'prettier-plugin-gherkin',
		'prettier-plugin-sh',
		'prettier-plugin-terraform-formatter',
	],
	printWidth: 80,
	tabWidth: 4,
	useTabs: true,
};

export default config;
