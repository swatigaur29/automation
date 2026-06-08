@checkout
@e2e
@gpay
@native
@payment
Feature: Native Google Pay Checkout

	Background:
		Given the native user selected a mobile delivery ticket
		And the native user is on the checkout screen

	@automation
	@android
	Scenario: Google Pay payment option renders within 1 second on Android
		When the native user opens the payment method selection
		Then the native user sees the Payment Method modal within 1000 milliseconds
		And the native user sees Google Pay in the payment method list within 1000 milliseconds

	@automation
	@ios
	Scenario: Google Pay payment option is absent on iOS
		When the native user opens the payment method selection
		Then the native user sees the Payment Method modal within 1000 milliseconds
		And the native user doesn't see Google Pay in the payment method list within 1000 milliseconds

	@automation
	@android
	Scenario: Render Google Pay text on submit button
		When the native user opens the payment method selection
		And the native user chooses the Google Pay payment option
		Then the native user sees the submit button text change to "Buy with G Pay"

	# deterministic-gap: Google account auth, Google Pay sheet completion, and order placement require external provider/account control.
	@manual
	@smoke
	Scenario: New User Completes checkout with Google Pay payment option
		Given the user is on an Android platform device
		When the user presses on the "Payment" section
		And the user chooses the Google Pay payment option
		And the user presses the "Buy with G Pay" button
		And the user sees the "Google Pay" Sign In modal
		And the user logs in with valid Google account credentials:
			"""
			Email or Phone
			Password
			"""
		And the user presses the "Pay" button in the "Google Pay" modal
		And the "Google Pay" modal closes
		And the user sees the "Almost Finished" page
		And the user provides details:
			"""
			Email Address:
			Phone Number:
			"""
		And the user presses on the submit button
		And the app continues the purchase process
		Then the user sees the "Order Confirmation" page

	# deterministic-gap: Google account auth, Google Pay sheet completion, and order placement require external provider/account control.
	@manual
	@smoke
	Scenario: Existing User Completes checkout with Google Pay payment option
		Given the user is on an Android platform device
		And the user completed authentication
		When the user presses on the "Payment" section
		And the user chooses the Google Pay payment option
		And the user presses on "Buy with G Pay" button
		And the user sees the "Google Pay" Sign In modal
		And the user logs in with valid Google account credentials:
			"""
			Email or Phone
			Password
			"""
		And the user presses the "Pay" button in the "Google Pay" modal
		And the "Google Pay" modal closes
		And the app continues the purchase process
		Then the user sees the "Order Confirmation" page

	# deterministic-gap: cancellation depends on external Google Pay sheet state and account auth.
	@manual
	Scenario Outline: User cancels Google Pay payment flow on mobile app
		Given the user is on an Android platform device
		And the user is <auth_state>
		When the user presses on the "Payment" section
		And the user chooses the Google Pay payment option
		And the user presses on "Buy with G Pay" button
		And the user sees the "Google Pay" Sign In modal
		And the user logs in with valid Google account credentials:
			"""
			Email or Phone
			Password
			"""
		And the user cancels the payment in the "Google Pay" modal
		Then the "Google Pay" modal closes
		And the user sees the "Checkout" page

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@manual
	# deterministic-gap: invalid Google account auth requires external provider account control.
	Scenario Outline: User authorizes Google Pay with invalid credentials on mobile app
		Given the user is on an Android platform device
		And the user is <auth_state>
		When the user presses on the "Payment" section
		And the user chooses the Google Pay payment option
		And the user presses on "Buy with G Pay" button
		And the user sees the "Google Pay" Sign In modal
		And the user logs in with invalid Google account credentials:
			"""
			Email or Phone: <email_or_phone>
			Password: <password>
			"""
		Then the inline error message "<expected_error_message>" is visible within 750 ms

		Examples:
			| auth_state      | email_or_phone         | password         | expected_error_message                                         |
			| authenticated   | invalid.user@gmail.com |                  | Couldn't find your Google Account                              |
			| authenticated   | valid.user@gmail.com   | invalid password | Wrong password. Try again or click Forgot password to reset it |
			| unauthenticated | invalid.user@gmail.com |                  | Couldn't find your Google Account                              |
			| unauthenticated | valid.user@gmail.com   | invalid password | Wrong password. Try again or click Forgot password to reset it |

	# deterministic-gap: expired wallet card state requires external Google Pay wallet setup.
	@manual
	Scenario: Display card expiration message on mobile app
		Given the user is on an Android platform device
		And the user completed authentication
		And the user added an expired card to Google Pay
		When the user presses on the "Payment" section
		And the user chooses the Google Pay payment option
		And the user presses on "Buy with G Pay" button
		And the user sees the "Google Pay" Sign In modal
		And the user logs in with valid Google account credentials:
			"""
			Email or Phone
			Password
			"""
		Then the user sees an "Update Expiration Date" message

	@manual
	# deterministic-gap: network failure inside the Google Pay sheet isn't controlled by this repo.
	Scenario Outline: Google Pay payment fails due to a network error on mobile app
		Given the user is on an Android platform device
		And the user is <auth_state>
		When the user presses on the "Payment" section
		And the user chooses the Google Pay payment option
		And the user presses on "Buy with G Pay" button
		And the user sees the "Google Pay" Sign In modal
		And the user logs in with valid Google account credentials:
			"""
			Email or Phone
			Password
			"""
		And the network connection becomes unavailable
		And the user presses the "Pay" button in the "Google Pay" modal
		Then the user sees a "No Internet Connection" modal with message:
			"""
			A network connection required to complete this task. Please connect to a Wi-Fi or data network.
			"""

		Examples:
			| auth_state      |
			| authenticated   |
			| unauthenticated |

	@manual
	# deterministic-gap: retry requires prior expired wallet card state and Google Pay sheet completion.
	Scenario: New User Retry Google Pay after expired card failure
		Given the user is on an Android platform device
		And the user previously saw an "Update Expiration Date" message
		And the user updates the card expiration date in Google Pay
		When the user presses on the "Payment" section
		And the user chooses the Google Pay payment option
		And the user presses on "Buy with G Pay" button
		And the user sees the "Google Pay" Sign In modal
		And the user logs in with valid Google account credentials:
			"""
			Email or Phone
			Password
			"""
		And the user presses the "Pay" button in the "Google Pay" modal
		And the user sees the "Almost Finished" page
		And the user provides details:
			"""
			Email Address:
			Phone Number:
			"""
		And the user presses on the submit button
		Then the user sees the "Order Confirmation" page

	@manual
	# deterministic-gap: retry requires prior expired wallet card state and Google Pay sheet completion.
	Scenario: Existing User Retry Google Pay after expired card failure
		Given the user is on an Android platform device
		And the user completed authentication
		And the user previously saw an "Update Expiration Date" message
		And the user updates the card expiration date in Google Pay
		When the user presses on the "Payment" section
		And the user chooses the Google Pay payment option
		And the user presses on "Buy with G Pay" button
		And the user sees the "Google Pay" Sign In modal
		And the user logs in with valid Google account credentials:
			"""
			Email or Phone
			Password
			"""
		And the user presses the "Pay" button in the "Google Pay" modal
		Then the user sees the "Order Confirmation" page

	@manual
	# deterministic-gap: retry requires controlled provider/network state after a failed Google Pay attempt.
	Scenario: New User Retry Google Pay after network failure
		Given the user is on an Android platform device
		And the user previously saw a network error message after payment attempt
		And the network connection becomes available
		When the user presses on the "Payment" section
		And the user chooses the Google Pay payment option
		And the user presses on "Buy with G Pay" button
		And the user sees the "Google Pay" Sign In modal
		And the user logs in with valid Google account credentials:
			"""
			Email or Phone
			Password
			"""
		And the user presses the "Pay" button in the "Google Pay" modal
		And the user no longer sees a "No Internet Connection" modal with message:
			"""
			A network connection required to complete this task. Please connect to a Wi-Fi or data network.
			"""
		And the user sees the "Almost Finished" page
		And the user provides details:
			"""
			Email Address:
			Phone Number:
			"""
		And the user presses on the submit button
		Then the user sees the "Order Confirmation" page

	@manual
	# deterministic-gap: retry requires controlled provider/network state after a failed Google Pay attempt.
	Scenario: Existing User Retry Google Pay after network failure
		Given the user is on an Android platform device
		And the user completed authentication
		And the user previously saw a network error message after payment attempt
		And the network connection becomes available
		When the user presses on the "Payment" section
		And the user chooses the Google Pay payment option
		And the user presses on "Buy with G Pay" button
		And the user sees the "Google Pay" Sign In modal
		And the user logs in with valid Google account credentials:
			"""
			Email or Phone
			Password
			"""
		And the user presses the "Pay" button in the "Google Pay" modal
		And the user no longer sees the previous network error message:
			"""
			A network connection required to complete this task. Please connect to a Wi-Fi or data network.
			"""
		And the app continues the purchase process
		Then the user sees the "Order Confirmation" page

	# deterministic-gap: retry requires prior Google Pay sheet cancellation and provider completion.
	@manual
	Scenario: New User Retry after canceling previous Google Pay attempt
		Given the user is on an Android platform device
		And the user previously canceled the Google Pay payment flow
		When the user presses on the "Payment" section
		And the user chooses the Google Pay payment option
		And the user presses on "Buy with G Pay" button
		And the user sees the "Google Pay" Sign In modal
		And the user logs in with valid Google account credentials:
			"""
			Email or Phone
			Password
			"""
		And the user presses the "Pay" button in the "Google Pay" modal
		And the user sees the "Almost Finished" page
		And the user provides details:
			"""
			Email Address:
			Phone Number:
			"""
		And the user presses on the submit button
		And the app continues the purchase process
		Then the user sees the "Order Confirmation" page

	# deterministic-gap: retry requires prior Google Pay sheet cancellation and provider completion.
	@manual
	Scenario: Existing User Retry after canceling previous Google Pay attempt
		Given the user is on an Android platform device
		And the user completed authentication
		And the user previously canceled the Google Pay payment flow
		When the user presses on the "Payment" section
		And the user chooses the Google Pay payment option
		And the user presses on "Buy with G Pay" button
		And the user sees the "Google Pay" Sign In modal
		And the user logs in with valid Google account credentials:
			"""
			Email or Phone
			Password
			"""
		And the user presses the "Pay" button in the "Google Pay" modal
		And the app continues the purchase process
		Then the user sees the "Order Confirmation" page
