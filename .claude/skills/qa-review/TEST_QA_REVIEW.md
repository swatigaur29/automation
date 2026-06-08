# Testing the QA Review Plugin

## Step 1: Create Test Branch

```bash
git checkout -b test/qa-review-validation
```

## Step 2: Introduce Deliberate Issues

Create a test feature file with known issues:

**features/test/payment-validation.feature:**

```gherkin
Feature: Payment validation test

	Scenario: User should complete payment
		Given I am on the payment page
		When the payment form should display
		Then I verify the payment was processed
```

Issues to detect:

- Line 3: Uses restricted pattern "should" (CRITICAL - Gherkin)
- Line 5: Uses restricted pattern "verify" (CRITICAL - Gherkin)
- Missing @web or @native tag (HIGH - Gherkin)

**steps/test/payment.steps.ts:**

```typescript
When("the payment form should display", async function () {
	// Direct driver access (CRITICAL - Cucumber)
	const form = await this.driver.findElement(
		By.css('[data-testid="payment-form"]'),
	);

	// Using any type (HIGH - TypeScript)
	const result: any = await form.isDisplayed();

	// Fixed timeout (CRITICAL - Test Quality)
	await new Promise((resolve) => setTimeout(resolve, 3000));
});
```

Issues to detect:

- Line 2: Direct driver access (CRITICAL - Cucumber)
- Line 5: Using `any` type (HIGH - TypeScript)
- Line 8: Fixed timeout with setTimeout (CRITICAL - Test Quality)
- Line 2: Missing await keyword before async operation (CRITICAL - TypeScript)

**pages/test/payment.page.ts:**

```typescript
export class PaymentPage {
	private driver: WebDriver; // Should be #driver

	constructor(driver: WebDriver) {
		this.driver = driver;
	}

	async submitPayment(cardNumber: string) {
		const button = await this.driver.findElement(By.css("button[0]")); // Index-based selector

		// Assertion in page object (CRITICAL)
		expect(button).toBeDefined();
		await button.click();
	}
}
```

Issues to detect:

- Line 2: Not using # for private field (HIGH - Page Object)
- Line 9: Index-based selector `[0]` (CRITICAL - Selectors)
- Line 12: Assertion in page object (CRITICAL - Page Object)
- Line 7: Missing return type (HIGH - TypeScript)

**selectors/test/payment.selectors.ts:**

```typescript
export const PAYMENT_SELECTORS = {
	// Mixed web and native selectors (CRITICAL - Cross-Platform)
	webButton: By.css('button[type="submit"]'),
	nativeButton: By.xpath("//XCUIElementTypeButton"),

	// Absolute XPath (CRITICAL - Selectors)
	form: By.xpath("/html/body/div[1]/form"),
};
```

Issues to detect:

- Lines 3-4: Mixed platform selectors (CRITICAL - Cross-Platform)
- Line 7: Absolute XPath (CRITICAL - Selectors)

## Step 3: Run QA Review

```bash
# Option 1: Using slash command
/qa-review

# Option 2: Via Skill tool (from Claude)
Skill tool with skill: "qa-review"
```

## Step 4: Verify Report Includes

### Lint Results Section

- Gherkin-lint errors for restricted patterns
- Biome TypeScript errors
- CSpell spelling errors (if any)

### Agent Findings

**Gherkin Agent:**

- [CRITICAL] payment-validation.feature:3 - Step uses restricted pattern "should"
- [CRITICAL] payment-validation.feature:5 - Step uses restricted pattern "verify"
- [HIGH] payment-validation.feature:3 - Missing @web or @native platform tag

**Cucumber Agent:**

- [CRITICAL] payment.steps.ts:2 - Step accesses this.driver directly

**Page Object Agent:**

- [HIGH] payment.page.ts:2 - Driver not private, uses 'private' keyword
- [CRITICAL] payment.page.ts:12 - Page object contains assertion

**Selectors Agent:**

- [CRITICAL] payment.selectors.ts:7 - Using absolute XPath
- [CRITICAL] payment.page.ts:9 - Index-based selector [0]

**Test Quality Agent:**

- [CRITICAL] payment.steps.ts:8 - Using setTimeout for 3-second wait

**TypeScript Agent:**

- [HIGH] payment.steps.ts:5 - Using 'any' type for result
- [HIGH] payment.page.ts:7 - Missing return type annotation

**Cross-Platform Agent:**

- [CRITICAL] payment.selectors.ts:3-4 - Web and native selectors mixed

### Overall Verdict

- Should be **NEEDS FIXES** (multiple CRITICAL issues)
- Severity counts should show: Critical: 8+, High: 3+

### Deduplication Check

- Index-based selector at payment.page.ts:9 should appear ONCE (not in both Selectors and Test Quality)
- Fixed timeout at payment.steps.ts:8 should appear ONCE (not in both Test Quality and Playwright)

## Step 5: Test Configuration

**Modify `.claude/qa-review-config.md`:**

```
skip-agents: playwright,appium
```

Run `/qa-review` again and verify:

- Playwright and Appium sections show "SKIPPED"
- Other agents still run

**Change verdict threshold:**

```
verdict-threshold: medium
```

Run `/qa-review` and verify:

- Overall verdict changes if only HIGH severity issues exist

## Step 6: Clean Up

```bash
git checkout main
git branch -D test/qa-review-validation
```

## Expected Performance

- **Total runtime**: Core verdict should be available within about 5 minutes for a typical PR, with enrichment passes adding time only for broader diffs
- **Context efficiency**: Orchestrator context stays minimal (agents run in background)
- **Report size**: ~500-1000 lines for a typical PR with findings

## Troubleshooting

### If plugin doesn't load:

```bash
# Verify plugin structure
cat .claude/plugins/qa-review/.claude-plugin/plugin.json

# Check Claude is aware of plugins
# Restart Claude Code session
```

### If linters fail:

- Check if gherkin-lint, biome, cspell are installed:
    ```bash
    npx gherkin-lint --version
    npx biome --version
    npx cspell --version
    ```
- If not installed, install them:
    ```bash
    npm install -D gherkin-lint @biomejs/biome cspell
    ```

### If agents timeout:

- Increase agent timeout in orchestrator (default is likely 30 seconds per agent)
- Check agent output files in background task output

### If deduplication isn't working:

- Verify findings have identical file:line references
- Check if issues are truly the same (not just similar)

## Success Criteria

✅ Plugin loads successfully
✅ Orchestrator dispatches the core agents first and only runs enrichment agents when applicable
✅ Each agent reviews its domain correctly
✅ Findings follow consistent format
✅ Deduplication removes duplicates
✅ Report is readable and actionable
✅ Configuration options work
✅ Linter integration works
✅ Verdict logic is correct
✅ Performance is acceptable for the core verdict
