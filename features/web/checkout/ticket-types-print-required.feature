@checkout
@web
Feature: Checkout print required tickets

	@automation
	@smoke
	Scenario Outline: Existing User purchase print required ticket
		Given the user completed authentication
		And the user chooses print required ticket
		And the user is on the checkout page
		When the user authorizes payment with <payment_method>
		Then the user sees the "Order Confirmation" page
		And the user sees the "Print Required" tag
		And the event date equals the item in the cart
		And the event time equals the item in the cart
		And the seat details equal the item in the cart

		Examples:
			| payment_method |
			| Affirm         |
			| Credit Card    |
			| PayPal         |

			@manual
	@smoke
	Scenario Outline: Existing User purchase print required ticket (with biometric payment)
		Given the user completed authentication
		And the user chooses print required ticket
		And the user is on the checkout page
		When the user authorizes payment with <payment_method>
		Then the user sees the "Order Confirmation" page
		And the user sees the "Print Required" tag
		And the event date equals the item in the cart
		And the event time equals the item in the cart
		And the seat details equal the item in the cart

		Examples:
			| payment_method |
			| Apple Pay      |
			| Google Pay     |

	@automation
	@smoke
	Scenario Outline: New User purchase print required ticket
		Given the user chooses print required ticket
		And the user completed authentication
		And the user is on the checkout page
		When the user authorizes payment with <payment_method>
		And the user provides the "Phone Number" "<phone_number>"
		And the user presses the "Continue" button
		Then the user sees the "Order Confirmation" page
		And the user sees the "Print Required" tag
		And the event date equals the item in the cart
		And the event time equals the item in the cart
		And the seat details equal the item in the cart

		Examples:
			| payment_method | phone_number|
			| Affirm         ||
			| Credit Card    ||
			| PayPal         ||

			@manual
	@smoke
	Scenario Outline: New User purchase print required ticket (with biometric payment)
		Given the user chooses print required ticket
		And the user completed authentication
		And the user is on the checkout page
		When the user authorizes payment with <payment_method>
		And the user provides the "Phone Number" "<phone_number>"
		And the user presses the "Continue" button
		Then the user sees the "Order Confirmation" page
		And the user sees the "Print Required" tag
		And the event date equals the item in the cart
		And the event time equals the item in the cart
		And the seat details equal the item in the cart

		Examples:
			| payment_method | phone_number|
			| Apple Pay      ||
			| Google Pay     ||
