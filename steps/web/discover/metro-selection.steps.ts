/**
 * @see {@link features/web/discover/metro-selection.feature}
 * @see {@link steps/common/home-common.steps.ts} — `Given the user is on the home page`
 */

import type { DataTable } from '@cucumber/cucumber';
import { Given, Then, When } from '@cucumber/cucumber';
import type { ActionResult } from '#pages/home/home.page';
import type { World } from '#support/world';

const METRO_PICKER_OPEN_TIMEOUT_MS = 10000;
const NATIVE_SECTION_VISIBLE_TIMEOUT_MS = 5_000;

function assertSuccess(result: ActionResult): void {
	if (!result.success) throw new Error(result.error);
}

/** Wraps async step body in try-catch and rethrows with step context for clearer failures. */
async function runStep(
	stepName: string,
	fn: () => Promise<void>,
): Promise<void> {
	try {
		await fn();
	} catch (err) {
		const msg = err instanceof Error ? err.message : String(err);
		throw new Error(`Step "${stepName}": ${msg}`);
	}
}

function tableColumnValues(dataTable: DataTable, columnIndex = 0): string[] {
	return dataTable
		.rows()
		.map((row) => row[columnIndex]?.trim() ?? '')
		.filter(Boolean);
}

Given(
	"the user's location is {string}",
	function (this: World, _locationType: string): Promise<never> {
		return Promise.reject(
			new Error(
				'Step "the user\'s location is <location_type>" is not automated; use @manual or mock location.',
			),
		);
	},
);

Then(
	'the user sees the metro automatically set to {string}',
	function (this: World, _expectedMetro: string): Promise<never> {
		return Promise.reject(
			new Error(
				'Step "the user sees the metro automatically set to" requires location; use @manual.',
			),
		);
	},
);

Then(
	'the user sees Home screen sections displaying events for {string}',
	function (this: World, _expectedMetro: string): Promise<never> {
		return Promise.reject(
			new Error(
				'Step "the user sees Home screen sections displaying events for" requires location; use @manual.',
			),
		);
	},
);

When(
	'the user presses the metro dropdown',
	async function (this: World): Promise<void> {
		await runStep('the user presses the metro dropdown', async () => {
			const result = await this.getPage('web', 'home').pressMetroDropdown();
			assertSuccess(result);
		});
	},
);

Then(
	'the user sees the {string} dropdown within {int} ms',
	async function (this: World, name: string, timeoutMs: number): Promise<void> {
		await runStep(
			'the user sees the {string} dropdown within {int} ms',
			async () => {
				if (name.toLowerCase().includes('metro picker')) {
					const result = await this.getPage(
						'web',
						'home',
					).seeMetroPickerDropdownWithin(timeoutMs);
					assertSuccess(result);
					return;
				}
				throw new Error(`Unknown dropdown "${name}"`);
			},
		);
	},
);

Then(
	'the user sees the following options in the metro picker:',
	async function (this: World, dataTable: DataTable): Promise<void> {
		await runStep(
			'the user sees the following options in the metro picker:',
			async () => {
				const options = tableColumnValues(dataTable);
				const result = await this.getPage('web', 'home').seeMetroPickerOptions(
					options,
				);
				assertSuccess(result);
			},
		);
	},
);

Given(
	'the user opens the {string} dropdown',
	async function (this: World, name: string): Promise<void> {
		await runStep('the user opens the {string} dropdown', async () => {
			if (name.toLowerCase().includes('metro picker')) {
				const result = await this.getPage(
					'web',
					'home',
				).openMetroPickerDropdown(METRO_PICKER_OPEN_TIMEOUT_MS);
				assertSuccess(result);
				return;
			}
			throw new Error(`Unknown dropdown "${name}"`);
		});
	},
);

When(
	'the user scrolls to find the {string} city option',
	async function (this: World, metro: string): Promise<void> {
		await runStep(
			'the user scrolls to find the {string} city option',
			async () => {
				const result = await this.getPage('web', 'home').scrollToMetroOption(
					metro,
				);
				assertSuccess(result);
			},
		);
	},
);

When(
	'the user presses the {string} city option',
	async function (this: World, metro: string): Promise<void> {
		await runStep('the user presses the {string} city option', async () => {
			const result = await this.getPage('web', 'home').pressMetroOption(metro);
			assertSuccess(result);
		});
	},
);

Then(
	'the user sees the metro city updates to {string} within {int} ms',
	async function (
		this: World,
		metro: string,
		timeoutMs: number,
	): Promise<void> {
		await runStep(
			'the user sees the metro city updates to {string} within {int} ms',
			async () => {
				const result = await this.getPage('web', 'home').seeMetroUpdatesTo(
					metro,
					timeoutMs,
				);
				assertSuccess(result);
			},
		);
	},
);

Then(
	'the user no longer sees the {string} dropdown',
	async function (this: World, name: string): Promise<void> {
		await runStep('the user no longer sees the {string} dropdown', async () => {
			if (name.toLowerCase().includes('metro picker')) {
				const result = await this.getPage(
					'web',
					'home',
				).seeMetroPickerDropdownNotVisible();
				assertSuccess(result);
				return;
			}
			throw new Error(`Unknown dropdown "${name}"`);
		});
	},
);

Then(
	'the user no longer sees the {string} dropdown button',
	async function (this: World, name: string): Promise<void> {
		await runStep(
			'the user no longer sees the {string} dropdown button',
			async () => {
				if (name.toLowerCase().includes('metro picker')) {
					const result = await this.getPage(
						'web',
						'home',
					).seeMetroPickerDropdownNotVisible();
					assertSuccess(result);
					return;
				}
				throw new Error(`Unknown dropdown "${name}"`);
			},
		);
	},
);

Then(
	'the user sees all Home screen sections refresh for {string} within {int} ms:',
	async function (
		this: World,
		_metro: string,
		timeoutMs: number,
		dataTable: DataTable,
	): Promise<void> {
		await runStep(
			'the user sees all Home screen sections refresh for {string} within {int} ms:',
			async () => {
				const sectionTitles = tableColumnValues(dataTable);
				const result = await this.getPage(
					'web',
					'home',
				).seeAllHomeSectionsRefreshFor(timeoutMs, sectionTitles);
				assertSuccess(result);
			},
		);
	},
);

When(
	'the user chooses an event from the {string} section',
	async function (this: World, sectionName: string): Promise<void> {
		await runStep(
			'the user chooses an event from the {string} section',
			async () => {
				const result = await this.getPage('web', 'home').chooseEventFromSection(
					sectionName,
				);
				assertSuccess(result);
			},
		);
	},
);

Then(
	'the user sees the listing page for the selected event',
	async function (this: World): Promise<void> {
		await runStep(
			'the user sees the listing page for the selected event',
			async () => {
				await Promise.resolve(); // satisfy useAwait: callback is async but seeListingPageForSelectedEvent is sync
				const result = this.getPage(
					'web',
					'home',
				).seeListingPageForSelectedEvent();
				assertSuccess(result);
			},
		);
	},
);

When(
	'the user presses the {string} logo',
	async function (this: World, name: string): Promise<void> {
		await runStep('the user presses the {string} logo', async () => {
			if (name.toLowerCase().includes('myapp')) {
				const result = await this.getPage('web', 'home').pressAppLogo();
				assertSuccess(result);
				return;
			}
			throw new Error(`Unknown logo "${name}"`);
		});
	},
);

Then(
	'the user sees the {string} dropdown button visible',
	async function (this: World, name: string): Promise<void> {
		await runStep(
			'the user sees the {string} dropdown button visible',
			async () => {
				if (name.toLowerCase().includes('metro picker')) {
					const result = await this.getPage(
						'web',
						'home',
					).seeMetroPickerDropdownVisible();
					assertSuccess(result);
					return;
				}
				throw new Error(`Unknown dropdown "${name}"`);
			},
		);
	},
);

Then(
	'the user sees the metro city {string} remains unchanged',
	async function (this: World, metro: string): Promise<void> {
		await runStep(
			'the user sees the metro city {string} remains unchanged',
			async () => {
				const result = await this.getPage('web', 'home').seeMetroRemains(metro);
				assertSuccess(result);
			},
		);
	},
);

When(
	'the user presses outside the {string} dropdown',
	async function (this: World, name: string): Promise<void> {
		await runStep(
			'the user presses outside the {string} dropdown',
			async () => {
				if (name.toLowerCase().includes('metro picker')) {
					const result = await this.getPage(
						'web',
						'home',
					).pressOutsideMetroPicker();
					assertSuccess(result);
					return;
				}
				throw new Error(`Unknown dropdown "${name}"`);
			},
		);
	},
);

Then(
	'the user sees the {string} dropdown closed',
	async function (this: World, name: string): Promise<void> {
		await runStep('the user sees the {string} dropdown closed', async () => {
			if (name.toLowerCase().includes('metro picker')) {
				const result = await this.getPage(
					'web',
					'home',
				).seeMetroPickerDropdownClosed();
				assertSuccess(result);
				return;
			}
			throw new Error(`Unknown dropdown "${name}"`);
		});
	},
);

Then(
	'the user sees the metro remains unchanged',
	async function (this: World): Promise<void> {
		await runStep('the user sees the metro remains unchanged', async () => {
			const result = await this.getPage(
				'web',
				'home',
			).seeMetroRemainsUnchanged();
			assertSuccess(result);
		});
	},
);

When(
	'the user presses the close button',
	async function (this: World): Promise<void> {
		await runStep('the user presses the close button', async () => {
			const result = await this.getPage('web', 'home').pressCloseButton();
			assertSuccess(result);
		});
	},
);

When(
	'the user swipes down the page',
	async function (this: World): Promise<void> {
		await runStep('the user swipes down the page', async () => {
			const result = await this.getPage('web', 'home').swipeDownPage();
			assertSuccess(result);
		});
	},
);

Then(
	'the user sees the {string} option remains sticky on the top of the page',
	async function (this: World, optionName: string): Promise<void> {
		await runStep(
			'the user sees the {string} option remains sticky on the top of the page',
			async () => {
				if (optionName.includes('Use My Location')) {
					const result = await this.getPage(
						'web',
						'home',
					).seeUseMyLocationOptionSticky();
					assertSuccess(result);
					return;
				}
				throw new Error(`Unknown sticky option "${optionName}"`);
			},
		);
	},
);

When(
	'the user presses the back button to return to the Home screen within {int} ms',
	async function (this: World, timeoutMs: number): Promise<void> {
		await runStep(
			'the user presses the back button to return to the Home screen within {int} ms',
			async () => {
				const result = await this.getPage('web', 'home').pressBackButton(
					timeoutMs,
				);
				assertSuccess(result);
			},
		);
	},
);

Then(
	'the user sees the metro remains {string}',
	async function (this: World, metro: string): Promise<void> {
		await runStep('the user sees the metro remains {string}', async () => {
			const result = await this.getPage('web', 'home').seeMetroRemains(metro);
			assertSuccess(result);
		});
	},
);

Then(
	'the user sees all Home screen sections display data for {string}',
	async function (this: World, _metro: string): Promise<void> {
		await runStep(
			'the user sees all Home screen sections display data for {string}',
			async () => {
				const result = await this.getPage(
					'web',
					'home',
				).seeAllHomeSectionsDisplayDataFor();
				assertSuccess(result);
			},
		);
	},
);

Given(
	'the user disables the network connection',
	function (this: World): Promise<never> {
		return Promise.reject(
			new Error(
				'Step "the user disables the network connection" is not automated; use @manual.',
			),
		);
	},
);

Then(
	"the user doesn't see the {string} section",
	function (this: World, _sectionName: string): Promise<never> {
		return Promise.reject(
			new Error(
				'Step "the user doesn\'t see the section" for network failure is not automated; use @manual.',
			),
		);
	},
);

Then(
	'the user sees the metro as {string}',
	function (this: World, _metro: string): Promise<never> {
		return Promise.reject(
			new Error(
				'Step "the user sees the metro as" for network failure is not automated; use @manual.',
			),
		);
	},
);

Given(
	'the user enables the network connection',
	function (this: World): Promise<never> {
		return Promise.reject(
			new Error(
				'Step "the user enables the network connection" is not automated; use @manual.',
			),
		);
	},
);

Given('the user refreshes the page', function (this: World): Promise<never> {
	return Promise.reject(
		new Error(
			'Step "the user refreshes the page" is not automated in this context; use @manual.',
		),
	);
});

Then(
	'the user sees the metro updates to {string} within {int} ms',
	async function (
		this: World,
		metro: string,
		timeoutMs: number,
	): Promise<void> {
		await runStep(
			'the user sees the metro updates to {string} within {int} ms',
			async () => {
				const result = await this.getPage('web', 'home').seeMetroUpdatesTo(
					metro,
					timeoutMs,
				);
				assertSuccess(result);
			},
		);
	},
);

Then(
	'the user sees the {string} section',
	async function (this: World, sectionName: string): Promise<void> {
		if (this.platform === 'native') {
			await this.getPage('native', 'account').waitForTitle(
				sectionName,
				NATIVE_SECTION_VISIBLE_TIMEOUT_MS,
			);
			return;
		}

		return Promise.reject(
			new Error(
				'Step "the user sees the section" for network recovery is not automated; use @manual.',
			),
		);
	},
);
