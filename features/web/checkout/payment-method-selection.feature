@checkout
@e2e
@payment
@web
Feature: Payment Method Selection

	Background:
		Given the user chooses a ticket
		And the user completes authentication
		And the user is on the checkout page

	@automation
	@smoke
	Scenario Outline: Default payment method for the user in the same session
		Given the user completes checkout using <payment_method>
		And the user is on the same login session
		And the user chooses a ticket
		When the user arrives at the checkout page
		Then the user sees the <payment_method> payment option <default_payment_selected> within 1000 ms
		And the user sees all other payment options unselected

		Examples:
			| payment_method | default_payment_selected |
			| Credit Card    | selected                 |

	@automation
	@smoke
	Scenario Outline: Default payment method for the user in a different session
		Given the user completes checkout using <payment_method>
		And the user logs out of the app
		And the user logs into the app
		And the user chooses a ticket
		When the user arrives at the checkout page
		Then the user sees the <payment_method> payment option <default_payment_selected> within 1000 ms
		And the user sees all other payment options unselected

		Examples:
			| payment_method | default_payment_selected |
			| Credit Card    | selected                 |

	@automation
	@smoke
	Scenario Outline: Choosing a payment method on checkout
		Given the user sees no payment method selected by default
		When the user chooses the <payment_method> payment option
		Then the user sees the <payment_method> payment option selected within 1000 ms
		And the user sees all other payment options unselected
		And the user remains on the checkout page at "/checkout"

		Examples:
			| payment_method |
			| PayPal         |
			| Affirm         |
			| Apple Pay      |
			| Google Pay     |
			| Credit Card    |

	@automation
	@smoke
	Scenario Outline: Affirm payment option availability based on listing price
		Given the order total is <price_condition>
		When the checkout page renders
		Then the user <affirm_visibility> Affirm as an available payment option within 750 ms

		Examples:
			| price_condition | affirm_visibility |
			| less than $50   | doesn't see       |
			| $50 or more     | sees              |
			| $20,000 or more | doesn't see       |

	@automation
	@smoke
	Scenario: Affirm payment option disappears when promo reduces checkout final price below $50
		Given the user chooses a listing of $50 or more
		And the user chooses Affirm as the payment method
		When the user applies a promotional code
		Then the order total is less than $50 within 1000 ms
		And Affirm no longer appears as a payment option within 750 ms
		And no payment method appears selected within 750 ms

	@automation
	Scenario: Affirm monthly payment amount decreases with promo
		Given the user chooses Affirm as the payment method
		And the user notes the displayed "as LOW as" monthly amount as $original_amount
		When the user applies a promotional code
		Then the "as LOW as" monthly amount is less than $original_amount within 1000 ms

	@automation
	Scenario: New user sees no default payment method selected
		Given the user is a new user
		And the user chooses a ticket
		And the user completes the authentication process
		And the user is on the checkout page
		When the user views the available payment options on the checkout page
		Then the user sees no payment method selected by default
