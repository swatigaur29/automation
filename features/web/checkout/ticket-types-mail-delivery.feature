@checkout
@web
Feature: Checkout mail delivery tickets

	@automation
	@smoke
	Scenario Outline: Existing User purchase mail delivery ticket
		Given the user completed authentication
		And the user chooses mail delivery ticket
		And the user is on the checkout page
		When the user authorizes payment with <payment_method>
		Then the user sees the page:
			"""
			Verify Billing Address
			"""
		And the user sees the message:
			"""
			Before delivering your tickets, we need to verify your billing address.
			"""
		And the user provides the details:
			"""
			Name: <user_name>
			Address: <ticket_delivery_address>
			Address Line 2: <optional_address_line_2>
			"""
		And the user presses the "Submit" button
		And the user sees the "Order Confirmation" page
		And the user sees the "Shipping Required" section with the message:
			"""
			This event requires your tickets shipped to you directly. Your order is all set, and you'll receive your tickets in the mail before the event.
			"""
		And the user sees the "Shipping Required" tag
		And the event date equals the item in the cart
		And the event time equals the item in the cart
		And the seat details equal the item in the cart

		Examples:
			| payment_method | user_name | ticket_delivery_address                       | optional_address_line_2 |
			| Affirm         | John Doe  | American Way NW, Lawrenceville, GA 30043, USA | Apt 10                  |
			| Credit Card    | John Doe  | American Way NW, Lawrenceville, GA 30043, USA | Apt 10                  |
			| PayPal         | John Doe  | American Way NW, Lawrenceville, GA 30043, USA | Apt 10                  |

			@manual
	@smoke
	Scenario Outline: Existing User purchase mail delivery ticket (with biometric payment)
		Given the user completed authentication
		And the user chooses mail delivery ticket
		And the user is on the checkout page
		When the user authorizes payment with <payment_method>
		Then the user sees the page:
			"""
			Verify Billing Address
			"""
		And the user sees the message:
			"""
			Before delivering your tickets, we need to verify your billing address.
			"""
		And the user provides the details:
			"""
			Name: <user_name>
			Address: <ticket_delivery_address>
			Address Line 2: <optional_address_line_2>
			"""
		And the user presses the "Submit" button
		And the user sees the "Order Confirmation" page
		And the user sees the "Shipping Required" section with the message:
			"""
			This event requires your tickets shipped to you directly. Your order is all set, and you'll receive your tickets in the mail before the event.
			"""
		And the user sees the "Shipping Required" tag
		And the event date equals the item in the cart
		And the event time equals the item in the cart
		And the seat details equal the item in the cart

		Examples:
			| payment_method | user_name | ticket_delivery_address                       | optional_address_line_2 |
			| Apple Pay      | John Doe  | American Way NW, Lawrenceville, GA 30043, USA | Apt 10                  |
			| Google Pay     | John Doe  | American Way NW, Lawrenceville, GA 30043, USA | Apt 10                  |

	@automation
	@smoke
	Scenario Outline: New User purchase mail delivery ticket
		Given the user chooses mail delivery ticket
		And the user completed authentication
		And the user is on the checkout page
		When the user authorizes payment with <payment_method>
		And the user provides the "Phone Number" "<phone_number>"
		And the user presses the "Continue" button
		Then the user sees the page:
			"""
			Verify Billing Address
			"""
		And the user sees the message:
			"""
			Before delivering your tickets, we need to verify your billing address.
			"""
		And the user provides the details:
			"""
			Name: <user_name>
			Address: <ticket_delivery_address>
			Address Line 2: <optional_address_line_2>
			"""
		And the user presses the "Submit" button
		And the user sees the "Order Confirmation" page
		And the user sees the "Shipping Required" section with the message:
			"""
			This event requires your tickets shipped to you directly. Your order is all set, and you'll receive your tickets in the mail before the event.
			"""
		And the user sees the "Shipping Required" tag
		And the event date equals the item in the cart
		And the event time equals the item in the cart
		And the seat details equal the item in the cart

		Examples:
			| payment_method | user_name | ticket_delivery_address                       | optional_address_line_2 | phone_number|
			| Affirm         | John Doe  | American Way NW, Lawrenceville, GA 30043, USA | Apt 10                  ||
			| Credit Card    | John Doe  | American Way NW, Lawrenceville, GA 30043, USA | Apt 10                  ||
			| PayPal         | John Doe  | American Way NW, Lawrenceville, GA 30043, USA | Apt 10                  ||

			@manual
	@smoke
	Scenario Outline: New User purchase mail delivery ticket (with biometric payment)
		Given the user chooses mail delivery ticket
		And the user completed authentication
		And the user is on the checkout page
		When the user authorizes payment with <payment_method>
		And the user provides the "Phone Number" "<phone_number>"
		And the user presses the "Continue" button
		Then the user sees the page:
			"""
			Verify Billing Address
			"""
		And the user sees the message:
			"""
			Before delivering your tickets, we need to verify your billing address.
			"""
		And the user provides the details:
			"""
			Name: <user_name>
			Address: <ticket_delivery_address>
			Address Line 2: <optional_address_line_2>
			"""
		And the user presses the "Submit" button
		And the user sees the "Order Confirmation" page
		And the user sees the "Shipping Required" section with the message:
			"""
			This event requires your tickets shipped to you directly. Your order is all set, and you'll receive your tickets in the mail before the event.
			"""
		And the user sees the "Shipping Required" tag
		And the event date equals the item in the cart
		And the event time equals the item in the cart
		And the seat details equal the item in the cart

		Examples:
			| payment_method | user_name | ticket_delivery_address                       | optional_address_line_2 | phone_number|
			| Apple Pay      | John Doe  | American Way NW, Lawrenceville, GA 30043, USA | Apt 10                  ||
			| Google Pay     | John Doe  | American Way NW, Lawrenceville, GA 30043, USA | Apt 10                  ||

	@automation
	Scenario Outline: Show error for invalid input on the Billing Address page for Existing User
		Given the user completed authentication
		And the user chooses mail delivery ticket
		And the user is on the checkout page
		When the user authorizes payment with <payment_method>
		Then the user sees the page:
			"""
			Verify Billing Address
			"""
		And the user sees the message:
			"""
			Before delivering your tickets, we need to verify your billing address.
			"""
		And the user provides the details:
			"""
			Name: <user_name>
			Address: <ticket_delivery_address>
			Address Line 2: <optional_address_line_2>
			"""
		And the user presses the "Submit" button
		And the inline error message "<expected_error_message>" is visible within 750 ms

		Examples:
			| payment_method | user_name | ticket_delivery_address                             | optional_address_line_2 | expected_error_message    |
			| Affirm         |           | American Way NW, Lawrenceville, GA 30043, USA       |                         | Please fill in this field |
			| Affirm         | John      |                                                     |                         | Please fill in this field |
			| Credit Card    |           | American Way NW, Lawrenceville, GA 30043, USA       |                         | Please fill in this field |
			| Credit Card    | John      |                                                     |                         | Please fill in this field |
			| PayPal         |           | American Way NW, Lawrenceville, GA 30043, USA       |                         | Please fill in this field |
			| PayPal         | John      |                                                     |                         | Please fill in this field |

			@manual
	Scenario Outline: Show error for invalid input on the Billing Address page for Existing User (with biometric payment)
		Given the user completed authentication
		And the user chooses mail delivery ticket
		And the user is on the checkout page
		When the user authorizes payment with <payment_method>
		Then the user sees the page:
			"""
			Verify Billing Address
			"""
		And the user sees the message:
			"""
			Before delivering your tickets, we need to verify your billing address.
			"""
		And the user provides the details:
			"""
			Name: <user_name>
			Address: <ticket_delivery_address>
			Address Line 2: <optional_address_line_2>
			"""
		And the user presses the "Submit" button
		And the inline error message "<expected_error_message>" is visible within 750 ms

		Examples:
			| payment_method | user_name | ticket_delivery_address                             | optional_address_line_2 | expected_error_message    |
			| Apple Pay      |           | American Way NW, Lawrenceville, GA 30043, USA       |                         | Please fill in this field |
			| Apple Pay      | John      |                                                     |                         | Please fill in this field |
			| Google Pay     |           | American Way NW, Lawrenceville, GA 30043, USA       |                         | Please fill in this field |
			| Google Pay     | John      |                                                     |                         | Please fill in this field |

	@automation
	Scenario Outline: Show error for invalid input on the Billing Address page for New User
		Given the user chooses mail delivery ticket
		And the user completed authentication
		And the user is on the checkout page
		When the user authorizes payment with <payment_method>
		And the user provides the "Phone Number" "<phone_number>"
		And the user presses the "Continue" button
		Then the user sees the page:
			"""
			Verify Billing Address
			"""
		And the user sees the message:
			"""
			Before delivering your tickets, we need to verify your billing address.
			"""
		And the user provides the details:
			"""
			Name: <user_name>
			Address: <ticket_delivery_address>
			Address Line 2: <optional_address_line_2>
			"""
		And the user presses the "Submit" button
		And the inline error message "<expected_error_message>" is visible within 750 ms

		Examples:
			| payment_method | user_name | ticket_delivery_address                             |  expected_error_message   | phone_number|
			| Affirm         |           | American Way NW, Lawrenceville, GA 30043, USA       | Please fill in this field ||
			| Affirm         | John      |                                                     | Please fill in this field ||
			| Credit Card    |           | American Way NW, Lawrenceville, GA 30043, USA       | Please fill in this field ||
			| Credit Card    | John      |                                                     | Please fill in this field ||
			| PayPal         |           | American Way NW, Lawrenceville, GA 30043, USA       | Please fill in this field ||
			| PayPal         | John      |                                                     | Please fill in this field ||

			@manual
	Scenario Outline: Show error for invalid input on the Billing Address page for New User (with biometric payment)
		Given the user chooses mail delivery ticket
		And the user completed authentication
		And the user is on the checkout page
		When the user authorizes payment with <payment_method>
		And the user provides the "Phone Number" "<phone_number>"
		And the user presses the "Continue" button
		Then the user sees the page:
			"""
			Verify Billing Address
			"""
		And the user sees the message:
			"""
			Before delivering your tickets, we need to verify your billing address.
			"""
		And the user provides the details:
			"""
			Name: <user_name>
			Address: <ticket_delivery_address>
			Address Line 2: <optional_address_line_2>
			"""
		And the user presses the "Submit" button
		And the inline error message "<expected_error_message>" is visible within 750 ms

		Examples:
			| payment_method | user_name | ticket_delivery_address                             |  expected_error_message   | phone_number|
			| Apple Pay      |           | American Way NW, Lawrenceville, GA 30043, USA       | Please fill in this field ||
			| Apple Pay      | John      |                                                     | Please fill in this field ||
			| Google Pay     |           | American Way NW, Lawrenceville, GA 30043, USA       | Please fill in this field ||
			| Google Pay     | John      |                                                     | Please fill in this field ||
