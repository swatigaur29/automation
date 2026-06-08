@affirm
@checkout
@e2e
@payment
@web
Feature: Affirm Checkout

	Background:
		Given the user selected a mobile delivery ticket
		And the user completes authentication
		And the user is on the checkout page

	@automation
	@smoke
	Scenario Outline: Affirm payment option renders within 1000 milliseconds
		Given the user chooses a ticket with a total price of <price>
		Then the user sees the Affirm payment is <expected_state> within 1000 milliseconds

		Examples:
			| price                  | expected_state |
			| less than $50          | disabled       |
			| between $50 and $30000 | enabled        |
			| greater than $30000    | disabled       |

	@automation
	@mobile-web
	@smoke
	Scenario: "Affirm Checkout" button remains sticky on mobile browser
		Given the user opened the app application on mobile browser
		And the user selected an Affirm-eligible ticket
		When the user chooses the Affirm payment option
		And the user scrolls down the page
		Then the user sees the "Affirm Checkout" button stick to the bottom of the page

	@automation
	@smoke
	Scenario: Render Affirm text on "Place Order" button
		Given the user selected an Affirm-eligible ticket
		When the user chooses the Affirm payment option
		Then the user sees the "Place Order" button text change to:
			"""
			Check out with Affirm
			"""

	@automation
	@smoke
	Scenario: Complete checkout with Affirm payment option
		Given the user selected an Affirm-eligible ticket
		When the user chooses the Affirm payment option
		And the user presses on the "Affirm Checkout" button
		And the user sees the "Get Started" modal within 1000 milliseconds
		And the user proceeds with valid user details:
			| first_name   | last_name   |
			| <first_name> | <last_name> |
		And the user sees the "Affirm Login" modal within 1000 milliseconds
		And the user login with valid Affirm test credentials:
			| mobile_number               | one_time_passcode |
			| <affirm_test_mobile_number> | <affirm_test_otp> |
		And the user opts a payment plan
		And the user presses on the "Choose this plan" button
		And the user sees the "Review and approve" modal
		And the user approves the payment
		Then the user sees the "Order Confirmation" page within 2000 milliseconds

	@automation
	@smoke
	Scenario: User cancels Affirm payment flow
		Given the user selected an Affirm-eligible ticket
		When the user chooses the Affirm payment option
		And the user presses on the "Affirm Checkout" button
		And the user sees the "Affirm" modal
		And the user cancels the payment in the "Affirm" modal
		Then the user sees the "Checkout" page
		And the "Affirm" payment option remains selected

	@manual
	Scenario: Affirm payment fails due to a network error
		Given the user selected an Affirm-eligible ticket
		When the user chooses the Affirm payment option
		And the user presses on the "Affirm Checkout" button
		And the user proceeds with valid user details:
			| first_name   | last_name   |
			| <first_name> | <last_name> |
		And the user sees the "Affirm Login" modal within 1000 milliseconds
		And the user provides valid Affirm test credentials:
			| mobile_number               | one_time_passcode |
			| <affirm_test_mobile_number> | <affirm_test_otp> |
		And the network connection becomes unavailable
		And the user attempts to authorize the payment
		Then the user sees the payment modal freeze
		And the checkout form becomes disabled while the payment modal remains frozen

	@manual
	Scenario: Retry Affirm payment after network failure
		Given the user previously saw a network error message after payment attempt
		And the network connection becomes available
		And the user selected an Affirm-eligible ticket
		When the user chooses the Affirm payment option
		And the user presses on the "Affirm Checkout" button
		And the user sees the "Get Started" modal within 1000 milliseconds
		And the user proceeds with valid user details:
			| first_name   | last_name   |
			| <first_name> | <last_name> |
		And the user sees the "Affirm Login" modal within 1000 milliseconds
		And the user provides valid Affirm test credentials:
			| mobile_number               | one_time_passcode |
			| <affirm_test_mobile_number> | <affirm_test_otp> |
		And the user opts a payment plan
		And the user presses on the "Choose this plan" button
		And the user sees the "Review and approve" modal
		And the user approves the payment
		Then the user sees the "Order Confirmation" page within 2000 milliseconds

	@automation
	@smoke
	Scenario: Retry after canceling previous Affirm attempt
		Given the user selected an Affirm-eligible ticket
		And the user chooses the Affirm payment option
		And the user sees the "Affirm" modal
		And the user cancels the payment in the "Affirm" modal
		When the user chooses the Affirm payment option
		And the user presses on the "Affirm Checkout" button
		And the user sees the "Get Started" modal within 1000 milliseconds
		And the user proceeds with valid user details:
			| first_name   | last_name   |
			| <first_name> | <last_name> |
		And the user sees the "Affirm Login" modal within 1000 milliseconds
		And the user provides valid Affirm test credentials:
			| mobile_number               | one_time_passcode |
			| <affirm_test_mobile_number> | <affirm_test_otp> |
		And the user opts a payment plan
		And the user presses on the "Choose this plan" button
		And the user sees the "Review and approve" modal
		And the user approves the payment
		Then the user sees the "Order Confirmation" page within 2000 milliseconds
