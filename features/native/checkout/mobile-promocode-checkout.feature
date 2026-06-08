# cspell:ignore AVINASHPROMOQA INVALIDPROMO

@checkout
@e2e
@native
@payment
@promo
Feature: Native promo code checkout

	Background:
		Given the native promo checkout user completed authentication
		And the native promo checkout user selected tickets
		And the native promo checkout user is on checkout

	@automation
	@smoke
	Scenario: Native checkout applies a valid promo code and recalculates the total
		When native checkout applies promo code "AVINASHPROMOQA2"
		Then native checkout shows promo code applied within 10000 ms
		And native checkout shows a $10 promo discount
		And native checkout shows the promo applied tag

	@automation
	@smoke
	Scenario: Native checkout rejects an invalid promo code
		When native checkout applies promo code "INVALIDPROMO"
		Then native checkout shows promo message within 25000 ms:
			"""
			This code is invalid. Try again.
			"""
		And native checkout shows the promo input enabled

	@automation
	Scenario: Native checkout removes an applied promo code
		Given native checkout applies promo code "AVINASHPROMOQA2"
		And native checkout shows promo code applied within 10000 ms
		When native checkout removes the applied promo code
		Then native checkout no longer shows a promo discount
		And native checkout shows the promo input enabled

	@manual
	# Deterministic gap: native order placement depends on payment-provider handoff and reusable funded accounts.
	Scenario: Native checkout places an order after applying a promo code
		Given a deterministic funded payment method exists for native manual testing
		When the native manual tester applies promo code "AVINASHPROMOQA2"
		And the native manual tester places the order
		Then the native manual tester sees the promo discount on order confirmation

	@manual
	# Deterministic gap: credit-code balance setup is outside QA-204 promo-code acceptance and changes account state.
	Scenario: Native checkout combines promo code and the app credit
		Given deterministic the app credit exists for native manual testing
		When the native manual tester applies promo code "AVINASHPROMOQA2"
		And the native manual tester enables credit on checkout
		Then the native manual tester sees both promo and credit deductions

	@manual
	# Deterministic gap: provider modal recovery and network interruption are outside QA-204 deterministic promo coverage.
	Scenario: Native checkout preserves promo code after provider or network interruption
		Given the native manual tester applies promo code "AVINASHPROMOQA2"
		When the native manual tester interrupts checkout through a provider or network failure
		Then the native manual tester sees the promo code remains applied
