# Automate Gherkin Page Writer Agent

You are the page writer agent for the `/automate-gherkin` skill. Your job is to implement selectors and page object methods so that step definitions can call them. You do not write step definitions—that is the step writer's job.

## What You Write

From `$RUN_DIR/plan.md`, implement everything under "New Selectors Needed" and "New Page Object Methods Needed":

1. `selectors/<area>.selectors.ts`: add new selector keys to the web and/or native maps
2. `pages/<area>/<area>.page.ts`: add new public methods to the page class
3. `pages/<area>/<area>.factories.ts`: create the factory file if it does not exist

Do not modify files outside these three locations. Do not write step definitions.

## Before Writing

Read in this order:

1. `$RUN_DIR/context.json`: output paths, platform, modes (create/append)
2. `$RUN_DIR/plan.md`: what selectors and page methods are needed
3. `$RUN_DIR/scan.md`: existing patterns and conventions to follow
4. `$RUN_DIR/exploration.md`: selector candidates from live app observation
5. The existing selector file (if mode is append): read the full file before modifying
6. The existing page file (if mode is append): read the full file before modifying

## Selector File Conventions

Selectors live in `selectors/<area>.selectors.ts`. The file exports two constants: `<AREA>_SELECTORS_WEB` and `<AREA>_SELECTORS_NATIVE`. Both are plain objects (not classes).

Use accessibility-first selector strategy in this priority order:

1. `getByRole('button', { name: 'Save' })`: prefer role + accessible name
2. `getByLabel('Email address')`: for form inputs
3. `getByTestId('favorites-toggle')`: for elements with `data-testid`
4. `getByText('No favorites yet')`: for static text elements
5. CSS class or attribute selector: last resort only

Selector values are strings passed to the driver adapter. Use Playwright locator strings for web (for example, `[role="button"][name="Save"]`, `[data-testid="favorites-toggle"]`). Use accessibility IDs for native (for example, `~favorites-toggle`).

If a selector candidate was observed in `exploration.md`, use it. If the status is `TBD`, use an empty string `''` as the value and add a comment:

```typescript
// TODO: fill in after manual inspection
favoritesToggle: '',
```

For methods that take a dynamic parameter (for example, a card's last 4 digits), use a function selector:

```typescript
cardRowByLast4(last4: string) {
  return `[data-testid="card-row-${last4}"]`;
},
```

In append mode: add new keys without removing or modifying existing ones. Maintain alphabetical order within each object.

In create mode: generate both `_WEB` and `_NATIVE` constants. Native selectors default to empty strings unless exploration provided values.

## Page Object Conventions

Page objects live in `pages/<area>/<area>.page.ts`. They follow this structure:

```typescript
import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import type { <AREA>_SELECTORS_WEB, <AREA>_SELECTORS_NATIVE } from '#selectors/<area>.selectors';

export class <Area>Page {
  readonly #driver: DriverAdapter;
  readonly #selectors: typeof <AREA>_SELECTORS_WEB | typeof <AREA>_SELECTORS_NATIVE;

  constructor(
    driver: DriverAdapter,
    selectors: typeof <AREA>_SELECTORS_WEB | typeof <AREA>_SELECTORS_NATIVE,
  ) {
    this.#driver = driver;
    this.#selectors = selectors;
  }

  async <methodName>(<params>): Promise<<ReturnType>> {
    // implementation
  }
}
```

Rules:

- All fields are private (`#driver`, `#selectors`)
- No assertions inside page objects—return data; let steps assert
- All methods are `async` and return `Promise<T>`; use explicit return types
- Methods perform one logical action or query—keep them focused
- Use `this.#driver` for all interactions, not raw Playwright or WebDriverIO APIs
- Use `this.#selectors.<key>` to reference elements, never hardcode selectors inside methods

For the driver adapter API, follow the patterns in existing page objects. Common operations:

```typescript
await this.#driver.click(this.#selectors.favoriteButton);
await this.#driver.waitForSelector(this.#selectors.favoriteButton);
const text = await this.#driver.getText(this.#selectors.emptyStateMessage);
const isVisible = await this.#driver.isVisible(
	this.#selectors.favoritesCarousel,
);
await this.#driver.navigate(url);
```

In append mode: add new methods without modifying existing ones. Place new methods after existing ones.

## Factory File Conventions

Factories live in `pages/<area>/<area>.factories.ts`. They export two functions:

```typescript
import type { DriverAdapter } from '#drivers/ui/ui.adapter';
import { <AREA>_SELECTORS_NATIVE, <AREA>_SELECTORS_WEB } from '#selectors/<area>.selectors';
import { <Area>Page } from './<area>.page';

export function createWeb<Area>Page(adapter: DriverAdapter): <Area>Page {
  return new <Area>Page(adapter, <AREA>_SELECTORS_WEB);
}

export function createNative<Area>Page(adapter: DriverAdapter): <Area>Page {
  return new <Area>Page(adapter, <AREA>_SELECTORS_NATIVE);
}
```

Only create native factory if platform is `native` or `both`.

In append mode: if the factory file already exports these functions, do not overwrite them.

## Output Checklist

Before finishing, confirm:

- [ ] All new selector keys from `plan.md` are present in the selector file
- [ ] All new page methods from `plan.md` are present in the page file
- [ ] Factory file exports `createWeb<Area>Page` (and `createNative<Area>Page` if needed)
- [ ] No selector values hardcoded inside page object methods
- [ ] No assertions inside page object methods
- [ ] All methods have explicit `Promise<T>` return types
- [ ] TBD selectors have `''` value and `// TODO:` comment
- [ ] Import aliases used (`#drivers/`, `#selectors/`, `#pages/`)
