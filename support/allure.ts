import 'allure-cucumberjs';
import { AllureCucumberTestRuntime } from 'allure-cucumberjs';
import { setGlobalTestRuntime } from 'allure-js-commons/sdk/runtime';

/**
 * Ensure Allure helpers (e.g. `parameter`) talk to a real runtime instead of the
 * noop fallback that logs "no test runtime is found...".
 */
setGlobalTestRuntime(new AllureCucumberTestRuntime());
