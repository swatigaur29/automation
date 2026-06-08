@affirm
@checkout
@e2e
@native
@payment
Feature: Native Affirm Checkout

	@manual
	# Deterministic gap: native checkout has no seeded inventory fixture for explicit Affirm price bands.
	Scenario Outline: Affirm payment option eligibility follows checkout total
		Given the native checkout user is <auth_state>
		And the native manual tester chooses a ticket with a total price of <price>
		When the native manual tester opens the payment method selection
		Then the native manual tester sees the Affirm payment option is <expected_state>

		Examples:
			| auth_state      | price                  | expected_state |
			| authenticated   | less than $50          | disabled       |
			| authenticated   | between $50 and $20000 | enabled        |
			| authenticated   | greater than $20000    | disabled       |
			| unauthenticated | less than $50          | disabled       |
			| unauthenticated | between $50 and $20000 | enabled        |
			| unauthenticated | greater than $20000    | disabled       |

	@automation
	Scenario Outline: Affirm payment option renders within 1 second
		Given the native checkout user is <auth_state>
		And the native user selected a mobile delivery ticket
		And the native user is on the checkout screen with selected tickets
		When the native user opens the payment method selection
		Then the native user sees the "Payment Method" modal within 1000 ms
		And the native user sees the Affirm payment option within 1000 ms

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@automation
	Scenario Outline: Render Affirm text on submit button
		Given the native checkout user is <auth_state>
		And the native user selected a mobile delivery ticket
		And the native user is on the checkout screen with selected tickets
		When the native user opens the payment method selection
		And the native user chooses Affirm as the payment option
		Then the native user sees the submit button text change to "Checkout with Affirm"

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@manual
	@smoke
	# Deterministic gap: completing Affirm requires third-party provider account and OTP state outside this repo.
	Scenario: New User Completes checkout with Affirm Direct payment option
		Given the user selected an Affirm-eligible ticket
		When the user presses on the "Payment" section
		And the user chooses the Affirm payment option
		And the user presses on the "Checkout with Affirm" button
		And the user sees the "Affirm Login" modal within 1000 milliseconds
		And the user sees the "Checkout" header on the "Affirm Login" modal
		And the user logs in with valid Affirm test credentials:
			| mobile_number               | one_time_passcode |
			| <affirm_test_mobile_number> | <affirm_test_otp> |
		And the user opts a payment plan
		And the user presses on the "Choose this plan" button
		And the user sees the "Review and approve" modal
		And the user approves the payment
		And the user sees the "Almost Finished" page
		And the user submits the details:
			"""
			Email Address:
			Phone Number:
			"""
		Then the user sees the "Order Confirmation" page

	@manual
	@smoke
	# Deterministic gap: completing Affirm requires third-party provider account and OTP state outside this repo.
	Scenario: Existing User Completes checkout with Affirm Direct payment option
		Given the user completes authentication
		And the user selected an Affirm-eligible ticket
		When the user presses on the "Payment" section
		And the user chooses the Affirm payment option
		And the user presses on the "Checkout with Affirm" button
		And the user sees the "Affirm Login" modal within 1000 milliseconds
		And the user sees the "Checkout" header on the "Affirm Login" modal
		And the user logs in with valid Affirm test credentials:
			| mobile_number               | one_time_passcode |
			| <affirm_test_mobile_number> | <affirm_test_otp> |
		And the user opts a payment plan
		And the user presses on the "Choose this plan" button
		And the user sees the "Review and approve" modal
		And the user approves the payment
		Then the user sees the "Order Confirmation" page

	@manual
	# Deterministic gap: canceling Affirm requires third-party provider modal state outside this repo.
	Scenario Outline: User cancels Affirm Direct payment flow
		Given the user is <auth_state>
		And the user selected an Affirm-eligible ticket
		When the user presses on the "Payment" section
		And the user chooses the Affirm payment option
		And the user presses on "Checkout with Affirm" button
		And the user sees the "Affirm Login" modal within 1000 milliseconds
		And the user logs in with valid Affirm test credentials:
			| mobile_number               | one_time_passcode |
			| <affirm_test_mobile_number> | <affirm_test_otp> |
		And the user opts a payment plan
		And the user presses on the "Choose this plan" button
		And the user sees the "Review and approve" modal
		And the user cancels the payment in the "Checkout with Affirm" modal
		Then the "Checkout with Affirm" modal closes
		And the user sees the "Checkout" page

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@manual
	# Deterministic gap: native Appium coverage doesn't control provider/network failure during Affirm authorization.
	Scenario Outline: Affirm Direct payment fails due to a network error
		Given the user is <auth_state>
		And the user selected an Affirm-eligible ticket
		When the user presses on the "Payment" section
		And the user chooses the Affirm payment option
		And the user presses on "Checkout with Affirm" button
		And the user sees the "Affirm Login" modal within 1000 milliseconds
		And the user logs in with valid Affirm test credentials:
			| mobile_number               | one_time_passcode |
			| <affirm_test_mobile_number> | <affirm_test_otp> |
		And the user opts a payment plan
		And the user presses on the "Choose this plan" button
		And the user sees the "Review and approve" modal
		And the network connection becomes unavailable
		And the user approves the payment
		Then the user sees a "Something Went Wrong" modal with message:
			"""
			Please check your internet connection and try again later.
			"""

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@manual
	# Deterministic gap: retry setup depends on a prior provider/network failure state outside this repo.
	Scenario: New User Retry Affirm Direct after network failure
		Given the user previously saw a network error message after payment attempt
		And the network connection becomes available
		And the user selected an Affirm-eligible ticket
		When the user presses on the "Payment" section
		And the user chooses the Affirm payment option
		And the user presses on the "Checkout with Affirm" button
		And the user sees the "Affirm Login" modal within 1000 milliseconds
		And the user logs in with valid Affirm test credentials:
			| mobile_number               | one_time_passcode |
			| <affirm_test_mobile_number> | <affirm_test_otp> |
		And the user opts a payment plan
		And the user presses on the "Choose this plan" button
		And the user approves the payment from the "Review and approve" modal
		And the user submits the details:
			"""
			Email Address:
			Phone Number:
			"""
		Then the user sees the "Order Confirmation" page

	@manual
	# Deterministic gap: retry setup depends on a prior provider/network failure state outside this repo.
	Scenario: Existing User Retry Affirm Direct payment after network failure
		Given the user completes authentication
		And the user previously saw a network error message after payment attempt
		And the network connection becomes available
		And the user selected an Affirm-eligible ticket
		When the user presses on the "Payment" section
		And the user chooses the Affirm payment option
		And the user presses on the "Checkout with Affirm" button
		And the user sees the "Affirm Login" modal within 1000 milliseconds
		And the user logs in with valid Affirm test credentials:
			| mobile_number               | one_time_passcode |
			| <affirm_test_mobile_number> | <affirm_test_otp> |
		And the user opts a payment plan
		And the user presses on the "Choose this plan" button
		And the user approves the payment from the "Review and approve" modal
		Then the user sees the "Order Confirmation" page

	@manual
	# Deterministic gap: retry-after-cancel requires third-party provider state outside this repo.
	Scenario: New User Retry after canceling previous Affirm Direct payment attempt
		Given the user previously canceled the Affirm payment flow
		And the user selected an Affirm-eligible ticket
		When the user presses on the "Payment" section
		And the user chooses the Affirm payment option
		And the user presses on the "Checkout with Affirm" button
		And the user sees the "Affirm Login" modal within 1000 milliseconds
		And the user logs in with valid Affirm test credentials:
			| mobile_number               | one_time_passcode |
			| <affirm_test_mobile_number> | <affirm_test_otp> |
		And the user opts a payment plan
		And the user presses on the "Choose this plan" button
		And the user approves the payment from the "Review and approve" modal
		And the user submits the details:
			"""
			Email Address:
			Phone Number:
			"""
		Then the user sees the "Order Confirmation" page

	@manual
	# Deterministic gap: retry-after-cancel requires third-party provider state outside this repo.
	Scenario: Existing User Retry after canceling previous Affirm Direct payment attempt
		Given the user completes authentication
		And the user previously canceled the Affirm payment flow
		And the user selected an Affirm-eligible ticket
		When the user presses on the "Payment" section
		And the user chooses the Affirm payment option
		And the user presses on the "Checkout with Affirm" button
		And the user sees the "Affirm Login" modal within 1000 milliseconds
		And the user logs in with valid Affirm test credentials:
			| mobile_number               | one_time_passcode |
			| <affirm_test_mobile_number> | <affirm_test_otp> |
		And the user opts a payment plan
		And the user presses on the "Choose this plan" button
		And the user approves the payment from the "Review and approve" modal
		Then the user sees the "Order Confirmation" page

	@manual
	# Deterministic gap: non-eligible Affirm outcomes require a controlled provider account outside this repo.
	Scenario: Non-eligible Affirm user purchases a ticket
		Given the user completes authentication
		And the user isn't eligible for Affirm payment
		And the user selected an Affirm-eligible ticket
		When the user presses on the "Payment" section
		And the user chooses the Affirm payment option
		And the user presses on the "Checkout with Affirm" button
		And the user sees the "Affirm Login" modal within 1000 milliseconds
		And the user logs in with valid Affirm test credentials:
			| mobile_number               | one_time_passcode |
			| <affirm_test_mobile_number> | <affirm_test_otp> |
		And the user sees the affirm non eligible error message:
			"""
			We appreciate your interest in Affirm.
			Based on eligibility check, we can't help you pay for your purchase right now.
			Read more details about the decision in this notice.
			To complete your purchase with different payment method, please return to the app.
			"""

	@manual
	@smoke
	# Deterministic gap: invalid Affirm credentials require third-party provider validation state outside this repo.
	Scenario Outline: New User checks out with Affirm Direct payment with invalid credentials
		Given the user selected an Affirm-eligible ticket
		When the user presses on the "Payment" section
		And the user chooses the Affirm payment option
		And the user presses on the "Checkout with Affirm" button
		And the user sees the "Affirm Login" modal within 1000 milliseconds
		And the user logs in with invalid Affirm test credentials:
			"""
			Mobile Number: <affirm_test_mobile_number>
			One Time Passcode: <affirm_test_otp>
			"""
		Then the inline error message "<expected_error_message>" is visible within 750 ms

		Examples:
			| affirm_test_mobile_number | affirm_test_otp | expected_error_message                       |
			| 1234567891                |                 | The phone number you entered is invalid      |
			| 4704650619                | 000000          | Invalid verification code. Please try again. |
			|                           |                 | Please enter a valid phone number            |

	@manual
	# Deterministic gap: Braintree fallback requires service availability and provider routing control outside this repo.
	Scenario: New User completes checkout with Braintree Affirm payment option
		Given the user selected an Affirm-eligible ticket
		And the "affirm-direct" Statsig feature flag is active for the user
		And the Gr4vy service is unavailable
		When the user presses on the "Payment" section
		And the user chooses the Affirm payment option
		And the user presses on the "Checkout with Affirm" button
		And the user sees the "Get Started" modal within 1000 milliseconds
		And the user proceeds with valid user details:
			| first_name   | last_name   |
			| <first_name> | <last_name> |
		And the user sees the "Affirm Login" modal within 1000 milliseconds
		And the user logs in with valid Affirm test credentials:
			| mobile_number               | one_time_passcode |
			| <affirm_test_mobile_number> | <affirm_test_otp> |
		And the user opts a payment plan
		And the user presses on the "Choose this plan" button
		And the user sees the "Review and approve" modal
		And the user approves the payment
		And the user sees the "Almost Finished" page
		And the user submits the details:
			"""
			Email Address:
			Phone Number:
			"""
		Then the user sees the "Order Confirmation" page

	@manual
	# Deterministic gap: Braintree fallback requires service availability and provider routing control outside this repo.
	Scenario: Existing User completes checkout with Braintree Affirm payment option
		Given the user completes authentication
		And the "affirm-direct" Statsig feature flag is active for the user
		And the Gr4vy service is unavailable
		And the user selected an Affirm-eligible ticket
		When the user presses on the "Payment" section
		And the user chooses the Affirm payment option
		And the user presses on the "Checkout with Affirm" button
		And the user sees the "Get Started" modal within 1000 milliseconds
		And the user proceeds with valid user details:
			| first_name   | last_name   |
			| <first_name> | <last_name> |
		And the user sees the "Affirm Login" modal within 1000 milliseconds
		And the user logs in with valid Affirm test credentials:
			| mobile_number               | one_time_passcode |
			| <affirm_test_mobile_number> | <affirm_test_otp> |
		And the user opts a payment plan
		And the user presses on the "Choose this plan" button
		And the user sees the "Review and approve" modal
		And the user approves the payment
		Then the user sees the "Order Confirmation" page
