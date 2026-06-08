# Playwright + TypeScript

End-to-end tests using [Playwright](https://playwright.dev) with TypeScript.

## Setup

```bash
npm install
npm run install:browsers
```

## Run tests

```bash
npm test                 # all projects, headless
npm run test:headed      # all projects, headed
npm run test:ui          # interactive UI mode
npm run test:chromium    # single browser
npm run test:debug       # debug with inspector
```

Override the base URL:

```bash
BASE_URL=https://example.com npm test
```

## Reports

```bash
npm run report           # open the last HTML report
```

## Codegen

```bash
npm run codegen https://example.com
```

## Type check

```bash
npm run typecheck
```
