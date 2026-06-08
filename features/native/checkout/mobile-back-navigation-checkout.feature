@checkout
@e2e
@navigation
@native
Feature: Native checkout back navigation

	@automation
	@smoke
	Scenario Outline: Native user navigates back from checkout screen to listing details
		Given the native checkout user is <auth_state>
		And the native user selected a mobile delivery ticket
		And the native user is on the checkout screen with selected tickets
		When the native user presses the checkout back button
		Then the native user arrives on the event listing details screen
		And the native user sees the previously selected ticket within 750 ms

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@manual
	@smoke
	Scenario Outline: Native user navigates back from checkout screen to seat selection
		Given the native checkout user is <auth_state>
		And the native user selected a mobile delivery ticket
		And the native user is on the checkout screen with selected tickets
		When the native user presses the checkout back button
		And the native user arrives on the event listing details screen
		And the native user presses the checkout back button
		And the native user arrives on the event listing screen
		And the native user presses the seat quantity button
		And the native user chooses a different seat quantity
		And the native user returns to the checkout screen
		Then the native user sees the updated ticket quantity on the checkout screen

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@automation
	Scenario Outline: Native user closes payment method selection
		Given the native checkout user is <auth_state>
		And the native user selected a mobile delivery ticket
		And the native user is on the checkout screen
		When the native user opens the payment method selection
		And the native user closes the Payment Method modal
		Then the native user returns to the checkout screen
		And the native user sees the ticket summary

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@automation
	Scenario Outline: Native user closes add new card form
		Given the native checkout user is <auth_state>
		And the native user selected a mobile delivery ticket
		And the native user is on the checkout screen
		When the native user opens the payment method selection
		And the native user chooses the Add New Card option
		And the native user sees the billing address form
		And the native user closes the Add New Card form
		Then the native user returns to the payment method selection
		And the native user sees the payment options

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@manual
	Scenario Outline: Native user navigates back with edge gestures
		Given the native checkout user is <auth_state>
		And the native user selected a mobile delivery ticket
		And the native user is on the checkout screen with selected tickets
		When the native user performs a right-swipe back gesture
		Then the native user arrives on the event listing details screen
		And the native user sees the previously selected ticket within 750 ms

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@manual
	Scenario Outline: Native user navigates back from payment provider handoff
		Given the native checkout user is <auth_state>
		And the native user selected a mobile delivery ticket
		And the native user is on the checkout screen
		And the native user chooses <payment_method> as the payment option
		When the native user cancels the provider handoff
		Then the native user returns to the checkout screen
		And the native user sees the ticket summary

		Examples:
			| auth_state      | payment_method |
			| authenticated   | PayPal         |
			| unauthenticated | PayPal         |
			| authenticated   | Affirm         |
			| unauthenticated | Affirm         |
			| authenticated   | Apple Pay      |
			| unauthenticated | Apple Pay      |
			| authenticated   | Google Pay     |
			| unauthenticated | Google Pay     |

	@manual
	Scenario: Native user navigates back from card verification modal
		Given the native checkout user completed authentication
		And the native user selected a mobile delivery ticket
		And the native user is checking out on a new device
		And the native user sees the card verification value modal
		When the native user presses the Cancel button
		Then the native user remains on the checkout screen
		And the native user sees the payment method selection

	@manual
	Scenario Outline: Native user navigates back from legal and information screens
		Given the native checkout user is <auth_state>
		And the native user selected a mobile delivery ticket
		And the native user is viewing the <page_name> from the checkout screen
		And the native user is on the <page_name> screen
		When the native user presses the checkout back button
		Then the native user returns to the checkout screen

		Examples:
			| auth_state      | page_name      |
			| authenticated   | Terms of Use   |
			| unauthenticated | Terms of Use   |
			| authenticated   | Privacy Policy |
			| unauthenticated | Privacy Policy |

	@manual
	Scenario: Native checkout state persists after app background
		Given the native checkout user completed authentication
		And the native user selected a mobile delivery ticket
		And the native user is on the checkout screen
		And the native user puts the application in the background
		When the native user returns to the application
		Then the native user sees the checkout screen
		And the native user sees the previously selected ticket quantities and types
		And the native user sees the previously entered contact form field values
		And the native user sees the previously entered billing form field values
		And the native user sees the previously selected payment method
		And the native user sees any previously applied promo codes
		And the native user is still on the same checkout step

	@manual
	Scenario: Native payment method selection persists when navigating back to checkout
		Given the native checkout user completed authentication
		And the native user selected a mobile delivery ticket
		And the native user is on the checkout screen with Card A already selected
		And the native user changes the payment method to Card B
		When the native user navigates back to the event listing details screen
		And the native user continues to checkout
		Then the native user arrives on the checkout screen
		And the native user sees Card B selected as the payment method

	@manual
	Scenario Outline: Native user navigates back from insurance selection
		Given the native checkout user is <auth_state>
		And the native user selected a mobile delivery ticket
		And the native user is on the checkout screen
		When the native user opens the insurance section
		And the native user sees the insurance options
		And the native user closes the insurance options
		Then the native user returns to the checkout screen
		And the native user sees the ticket summary

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@manual
	Scenario Outline: Native user navigates back from transfer required screen for MLB tickets
		Given the native checkout user is <auth_state>
		And the native user selected <ticket_type> tickets
		And the native user is on the checkout screen
		And the native user chooses credit card as the payment option
		And the native user presses the Buy with 1 Tap button
		And the native user sees the transfer required screen
		When the native user presses the checkout back button
		Then the native user returns to the event listing details screen
		And the native user sees the ticket name, price, date, and time

		Examples:
			| auth_state      | ticket_type             |
			| authenticated   | MLB TM                  |
			| unauthenticated | MLB TM                  |
			| authenticated   | MLB TDC                 |
			| unauthenticated | MLB TDC                 |
			| authenticated   | Non-TM/TDC MLB ticket   |
			| unauthenticated | Non-TM/TDC MLB ticket   |

	@manual
	Scenario Outline: Native user navigates back from shipping details screen for physical delivery
		Given the native checkout user is <auth_state>
		And the native user selected physical delivery tickets
		And the native user is on the checkout screen
		And the native user chooses credit card as the payment option
		And the native user presses the Buy with 1 Tap button
		And the native user sees the shipping details screen
		When the native user presses the checkout back button
		Then the native user returns to the event listing details screen
		And the native user sees the ticket name, price, date, and time

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |
