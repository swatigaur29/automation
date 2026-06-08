# cspell:words Astros, Mets, Phillies, Dodgers, Mariners, Red Sox, Tigers, Cubs, Yankees, Blue Jays, Orioles, Cardinals, Giants, Rays, Braves, Diamondbacks, Brewers, Marlins, Twins, Reds, Padres, White Sox, Pirates, Rangers, Rockies, Nationals, Angels, Royals, Guardians, Athletics
@checkout
@e2e
@mlb
@native
Feature: Native MLB ticket checkout

	@automation
	@smoke
	Scenario Outline: Native MLB data disclosure appears on checkout
		Given the native user opens checkout for an <ticket_type> ticket
		Then the native user sees the MLB data disclosure within 5000 ms
		And the native user sees the MLB data disclosure mentioning "<selected_mlb_team>"
		And the native user sees the MLB Privacy Policy link

		Examples:
			| ticket_type | selected_mlb_team |
			| MLB TM      | Seattle Mariners  |
			| MLB TDC     | Seattle Mariners  |

	@automation
	@smoke
	Scenario: Native MLB opt-in checkbox starts unchecked
		Given the native user opens checkout for an MLB TM ticket
		Then the native user sees the MLB opt-in checkbox unchecked and enabled

	@automation
	@smoke
	Scenario Outline: Native MLB Authorized Ticket Marketplace badge appears for MLB transfer tickets
		Given the native user opens checkout for an <ticket_type> ticket
		Then the native user sees the "Authorized Ticket Marketplace of MLB" badge on checkout

		Examples:
			| ticket_type |
			| MLB TM      |
			| MLB TDC     |

	@manual
	Scenario: Native non-MLB checkout omits MLB disclosure
		Given the native manual tester opens checkout for a non-MLB mobile transfer ticket
		Then the native manual tester doesn't see the MLB data disclosure section
		And the native manual tester doesn't see the MLB opt-in checkbox

	Scenario Outline: Native MLB checkout completes with credit card and MLB account information
		Given the native user opens checkout for an <ticket_type> ticket
		When the native user <mlb_opt_in_checkbox_action> the MLB opt-in checkbox
		And the native user chooses Credit Card as the payment method
		And the native user submits the order
		And the native user enters MLB Ballpark account information
		Then the native user sees the "Order Confirmation" page within 2000 ms
		And the native checkout ticket summary shows the "Verified MLB Tickets" badge

		@automation
		@smoke
		Examples: Automated
			| ticket_type | mlb_opt_in_checkbox_action |
			| MLB TM      | leaves unchecked           |
			| MLB TDC     | leaves unchecked           |

		# Native opt-in selected-state selectors aren't stable enough yet to
		# assert the checked path without false failures.
		@manual
		Examples: Manual
			| ticket_type | mlb_opt_in_checkbox_action |
			| MLB TM      | checks                     |
			| MLB TDC     | checks                     |

	# Provider handoffs require signed-in device wallets or third-party sandbox
	# sessions. Keep them manual until native payment fixtures and selectors exist.
	@manual
	Scenario Outline: Native MLB checkout completes with device or provider payment methods
		Given the native user opens checkout for an <ticket_type> ticket
		When the native manual tester presses the MLB opt-in checkbox
		And the native manual tester chooses <payment_method> as the payment method
		And the native manual tester authorizes the provider payment
		And the native manual tester enters the email, first name and last name associated with the MLB Ballpark account
		Then the native manual tester sees the "Order Confirmation" page within 2000 ms

		Examples:
			| ticket_type | payment_method |
			| MLB TM      | Apple Pay      |
			| MLB TM      | Google Pay     |
			| MLB TM      | PayPal         |
			| MLB TM      | Affirm         |
			| MLB TDC     | Apple Pay      |
			| MLB TDC     | Google Pay     |
			| MLB TDC     | PayPal         |
			| MLB TDC     | Affirm         |

	# These paths depend on account state, network controls, or same-session order
	# history that's not deterministic in the current Appium harness.
	@manual
	Scenario Outline: Native MLB checkout preserves account and recovery behavior
		Given the native user opens checkout for an <ticket_type> ticket
		When the native manual tester exercises the <condition> path
		Then the native manual tester recovers and completes MLB checkout

		Examples:
			| ticket_type | condition                          |
			| MLB TM      | unauthenticated contact collection |
			| MLB TM      | subsequent purchase account reuse  |
			| MLB TM      | app background and foreground      |
			| MLB TM      | network interruption               |
			| MLB TDC     | unauthenticated contact collection |
			| MLB TDC     | subsequent purchase account reuse  |
			| MLB TDC     | app background and foreground      |
			| MLB TDC     | network interruption               |
