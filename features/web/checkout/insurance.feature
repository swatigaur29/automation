@checkout
@e2e
@insurance
@web
Feature: Checkout with insurance option

	Background:
		Given the user selected a mobile delivery ticket for a USA event
		And the user completes authentication with a new account
		And the user is on the checkout page
		And the user chooses "PayPal" payment option

	@automation
	@smoke
	Scenario: Insurance option section renders within 1 second
		Then the user sees a "Make My Purchase Reimbursable" section within 1000 milliseconds with message:
			"""
			Get 100% reimbursed for your purchase if you can't attend your event due to illness, injury, involuntary unemployment, and more.
			"""
		And the user sees the "Recommended" tag for the "Yes, Add Ticket Protection" option

	@automation
	@smoke
	Scenario: Insurance option not selected by default
		Then the user sees an insurance option that's not selected by default

	@automation
	@smoke
	Scenario: Insurance options display correct coverage details
		Then the user sees insurance coverage details with pricing
		And the user sees insurance terms and conditions

	@automation
	@smoke
	Scenario: User chooses to add ticket protection
		When the user chooses to add ticket protection
		Then the user sees the "Make My Purchase Reimbursable" modal
		And the user fills in the insurance details:
			| field       | value |
			| First Name  | Test  |
			| Last Name   | User  |
			| Postal Code | 95112 |
		And the user submits the details
		And the user sees the insurance amount added to the total

	@automation
	@smoke
	Scenario: User apply promo code along with insurance option
		Given the user chooses to add ticket protection
		And the user sees the "Make My Purchase Reimbursable" modal
		And the user fills in the insurance details:
			| field       | value |
			| First Name  | Test  |
			| Last Name   | User  |
			| Postal Code | 95112 |
		And the user submits the details
		And the user sees the insurance amount added to the total
		And the user records the checkout total
		When the user presses the "Add Promo Code" link
		And the user sees the "Add Promo" modal
		And the user provides valid promo code "AVINASHPROMOQA2"
		And the user presses on the "Apply" button
		Then the user sees the promo code discount amount
		And the user sees the total amount reduced

	@automation
	@smoke
	Scenario Outline: Complete checkout with insurance option
		Given the user chooses the "Yes, Add Ticket Protection" option
		And the user sees the "Make My Purchase Reimbursable" modal within 1000 ms
		And the user fills in the insurance details:
			| field       | value |
			| First Name  | Test  |
			| Last Name   | User  |
			| Postal Code | 95112 |
		And the user submits the details
		And the user sees the insurance amount added to the total
		When the user completes checkout with <payment_method> payment option
		Then the user sees the "Order Confirmation" page
		And the user sees the insurance status as pending with the message:
			"""
			Your ticket protection order is processing. You'll receive an email once it's complete.
			"""
		And the XCover Ticket Protection appears below the Total in the "Order Confirmation" page
		And the user sees the insurance amount is same as the one displayed on the checkout page
		And the total amount doesn't include the insurance amount

		Examples:
			| payment_method |
			| Affirm         |
			| Credit Card    |
			| PayPal         |

	@automation
	@smoke
	Scenario Outline: Complete checkout without insurance option
		Given the user chooses the "No, I don't want insurance" option
		And the user doesn't see the "Make My Purchase Reimbursable" modal
		And the user sees the insurance amount isn't added to the total amount
		When the user completes checkout with <payment_method> payment option
		Then the user sees the "Order Confirmation" page
		And the user doesn't see insurance section on the "Order Confirmation" page

		Examples:
			| payment_method |
			| Affirm         |
			| Credit Card    |
			| Google Pay     |
			| PayPal         |

	@manual
	@smoke
	Scenario: Change of insurance status from "Pending" to "Protected"
		Given the user completes checkout with insurance
		When the user goes to the Order Confirmation page
		Then the user doesn't see the insurance status as "Pending"
		And the user sees the insurance status as "Protected"
		And the user sees the insurance protection section with the following message:
			"""
			Your purchase protected. Check your email for details about your booking from XCover.
			"""

	@automation
	Scenario: Learn more about insurance
		Given the user completes checkout with insurance
		And the user sees the "Protected by XCover" label on "Order Confirmation" page
		Then the user sees the XCover website in a new tab within 1500 ms

	@automation
	@smoke
	Scenario: User deselects insurance option
		Given the user chooses the insurance option
		And the user sees the "Make My Purchase Reimbursable" modal
		When the user closes the "Make My Purchase Reimbursable" modal
		Then the user sees the insurance option as deselected
		And the user sees the insurance amount removed from the total amount

	@automation
	Scenario: Insurance terms and conditions display
		Given the user sees insurance terms and conditions section
		When the user presses on the "View Details" link
		Then the user sees the XCover website in the same tab within 1500 ms

	@automation
	@smoke
	Scenario Outline: Insurance section hidden when user chooses Google Pay or affirm direct or Venmo payment option
		Given the user sees a "Make My Purchase Reimbursable" section
		When the user chooses "<payment_method>" payment option
		Then the user no longer sees a "Make My Purchase Reimbursable" section

		Examples:
			| payment_method |
			| Affirm Direct  |
			| Google Pay     |
			| Venmo          |

	@automation
	@smoke
	Scenario: Insurance section hidden for Canadian metros
		Given the user chooses a ticket for a Canada event
		And the user is on the checkout page
		Then the user doesn't see a "Make My Purchase Reimbursable" section

	@automation
	Scenario Outline: Show error for invalid input on "Make My Purchase Reimbursable" modal
		Given the user chooses the "Yes, Add Ticket Protection" option
		And the user sees the "Make My Purchase Reimbursable" modal
		When the user enters the user details:
			"""
			First Name: <first_name>
			Last Name: <last_name>
			Postal Code: <postal_code>
			"""
		And the user submits the details
		Then the user sees the "<expected_error_message>" error message in the "Make My Purchase Reimbursable" modal

		Examples:
			| first_name | last_name | postal_code | expected_error_message              |
			|            | John      | 95112       | Please fill in this field           |
			| David      |           | 95112       | Please fill in this field           |
			| David      | John      |             | Please fill in this field           |
			| David      | John      | asd         | Please enter a valid US postal code |
