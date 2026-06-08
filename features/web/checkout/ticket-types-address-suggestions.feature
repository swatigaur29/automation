@checkout
@web
Feature: Checkout address suggestions

	@automation
	Scenario Outline: Show address suggestions for Existing User using Google Maps on Billing Address Collection page
		Given the user completed authentication
		And the user chooses mail delivery ticket
		And the user is on the checkout page
		And the user authorizes payment with <payment_method>
		And the user sees the page:
			"""
			Verify Billing Address
			"""
		When the user types a partial address in the "Address" field
		Then the address suggestions list is visible with results matching the entered text within 750 ms
		And the user chooses an address from the suggestions list
		And the "Address" field populates with the selected suggestion
		And the user types a partial address in the "Address Line 2" field
		And the address suggestions list isn't visible

		Examples:
			| payment_method |
			| Affirm         |
			| Credit Card    |
			| PayPal         |

	@manual
	Scenario Outline: Show address suggestions for Existing User using Google Maps on Billing Address Collection page with wallet payment
		Given the user completed authentication
		And the user chooses mail delivery ticket
		And the user is on the checkout page
		And the user authorizes payment with <payment_method>
		And the user sees the page:
			"""
			Verify Billing Address
			"""
		When the user types a partial address in the "Address" field
		Then the address suggestions list is visible with results matching the entered text within 750 ms
		And the user chooses an address from the suggestions list
		And the "Address" field populates with the selected suggestion
		And the user types a partial address in the "Address Line 2" field
		And the address suggestions list isn't visible

		Examples:
			| payment_method |
			| Apple Pay      |
			| Google Pay     |

	@automation
	Scenario Outline: Show address suggestions for New User using Google Maps on Billing Address Collection page
		Given the user chooses mail delivery ticket
		And the user completed authentication
		And the user is on the checkout page
		And the user authorizes payment with <payment_method>
		And the user provides the "Phone Number" "<phone_number>"
		And the user presses the "Continue" button
		And the user sees the page:
			"""
			Verify Billing Address
			"""
		When the user types a partial address in the "Address" field
		Then the address suggestions list is visible with results matching the entered text within 750 ms
		And the user chooses an address from the suggestions list
		And the "Address" field populates with the selected suggestion
		And the user types a partial address in the "Address Line 2" field
		And the address suggestions list isn't visible

		Examples:
			| payment_method | phone_number |
			| Affirm         |              |
			| Credit Card    |              |
			| PayPal         |              |

	@manual
	Scenario Outline: Show address suggestions for New User using Google Maps on Billing Address Collection page with wallet payment
		Given the user chooses mail delivery ticket
		And the user completed authentication
		And the user is on the checkout page
		And the user authorizes payment with <payment_method>
		And the user provides the "Phone Number" "<phone_number>"
		And the user presses the "Continue" button
		And the user sees the page:
			"""
			Verify Billing Address
			"""
		When the user types a partial address in the "Address" field
		Then the address suggestions list is visible with results matching the entered text within 750 ms
		And the user chooses an address from the suggestions list
		And the "Address" field populates with the selected suggestion
		And the user types a partial address in the "Address Line 2" field
		And the address suggestions list isn't visible

		Examples:
			| payment_method | phone_number |
			| Apple Pay      |              |
			| Google Pay     |              |

	@manual
	Scenario Outline: Google Maps service is unavailable for Existing User on the Billing Address page
		Given the user completed authentication
		And the user chooses mail delivery ticket
		And the user is on the checkout page
		And the user authorizes payment with <payment_method>
		And the user sees the page:
			"""
			Verify Billing Address
			"""
		And Google Maps address suggestions are unavailable
		When the user types a partial address in the "Address" field
		Then the address suggestions list is empty
		And the inline message "Address suggestions are temporarily unavailable" is visible

		Examples:
			| payment_method |
			| Affirm         |
			| Apple Pay      |
			| Credit Card    |
			| Google Pay     |
			| PayPal         |

	@manual
	Scenario Outline: Google Maps service is unavailable for New User on the Billing Address page
		Given the user chooses mail delivery ticket
		And the user completed authentication
		And the user is on the checkout page
		And the user authorizes payment with <payment_method>
		And the user provides the "Phone Number" "<phone_number>"
		And the user presses the "Continue" button
		And the user sees the page:
			"""
			Verify Billing Address
			"""
		And Google Maps address suggestions are unavailable
		When the user types a partial address in the "Address" field
		Then the address suggestions list is empty
		And the inline message "Address suggestions are temporarily unavailable" is visible

		Examples:
			| payment_method | phone_number |
			| Affirm         |              |
			| Apple Pay      |              |
			| Credit Card    |              |
			| Google Pay     |              |
			| PayPal         |              |

	@manual
	Scenario Outline: User uses browser auto suggestion for address details
		Given the user completed authentication
		And the user's "Name" exists in the browser cache
		And the user's "Address" exists in the browser cache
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
		And the user chooses "Name" from the browser suggestion list
		And the user chooses "Address" from the browser suggestion list

		Examples:
			| payment_method |
			| Affirm         |
			| Apple Pay      |
			| Credit Card    |
			| Google Pay     |
			| PayPal         |
