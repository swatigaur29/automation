import { CARD_BRAND_OVERRIDES } from './checkout.constants';

/**
 * Normalizes a card brand name to a consistent format for use in selectors.
 * Handles word separators (spaces, underscores) and applies brand-specific overrides.
 *
 * @param input - The card brand name to normalize
 * @returns The normalized brand key (e.g., "american-express", "visa")
 */
export function normalizeCardBrand(input: string): string {
	const normalized = input.trim().toLowerCase();

	// Apply brand-specific overrides first
	const override = CARD_BRAND_OVERRIDES[normalized];
	if (override !== undefined) {
		return override;
	}

	// Normalize word separators (spaces and underscores) to hyphens
	return normalized.replace(/[\s_]+/g, '-');
}
