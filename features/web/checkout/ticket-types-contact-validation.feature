@checkout
@web
Feature: Checkout contact information validation

	@automation
	Scenario Outline: Show error for invalid input on the Contact Information page
		Given the user completed authentication
		And the user chooses mobile transfer ticket
		And the user is on the checkout page
		And the user authorizes payment with <payment_method>
		And the user sees the page:
			"""
			Verify Your Contact Information
			"""
		When the user submits the page with:
			"""
			First Name: <first_name>
			Last Name: <last_name>
			Email Address: <email_address>
			"""
		Then the inline error message "<expected_error_message>" is visible within 750 ms

		Examples:
			| payment_method | first_name | last_name | email_address        | expected_error_message    |
			| Affirm         |            | David     | qa.user@example.test | Please fill in this field |
			| Affirm         | John       |           | qa.user@example.test | Please fill in this field |
			| Affirm         | John       | David     |                      | Email address required    |
			| Credit Card    |            | David     | qa.user@example.test | Please fill in this field |
			| Credit Card    | John       |           | qa.user@example.test | Please fill in this field |
			| Credit Card    | John       | David     |                      | Email address required    |
			| PayPal         |            | David     | qa.user@example.test | Please fill in this field |
			| PayPal         | John       |           | qa.user@example.test | Please fill in this field |
			| PayPal         | John       | David     |                      | Email address required    |

@manual
	Scenario Outline: Show error for invalid input on the Contact Information page (with biometric payment)
		Given the user completed authentication
		And the user chooses mobile transfer ticket
		And the user is on the checkout page
		And the user authorizes payment with <payment_method>
		And the user sees the page:
			"""
			Verify Your Contact Information
			"""
		When the user submits the page with:
			"""
			First Name: <first_name>
			Last Name: <last_name>
			Email Address: <email_address>
			"""
		Then the inline error message "<expected_error_message>" is visible within 750 ms

		Examples:
			| payment_method | first_name | last_name | email_address        | expected_error_message    |
			| Apple Pay      |            | David     | qa.user@example.test | Please fill in this field |
			| Apple Pay      | John       |           | qa.user@example.test | Please fill in this field |
			| Apple Pay      | John       | David     |                      | Email address required    |
			| Google Pay     |            | David     | qa.user@example.test | Please fill in this field |
			| Google Pay     | John       |           | qa.user@example.test | Please fill in this field |
			| Google Pay     | John       | David     |                      | Email address required    |
