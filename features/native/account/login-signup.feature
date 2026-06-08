@account
@auth
@e2e
@native
@login
Feature: Native Login and Signup

	Background:
		Given the user opens the native the app app
		And the user is "unauthenticated"

	# Manual: deterministic SMS inbox and existing-account phone fixtures aren't wired to the native harness.
	@manual
	@smoke
	@p0
	Scenario Outline: Existing user logs in with SMS OTP from protected native entry points
		Given the user is on the <entry_point> entry point
		When the user starts login from the protected action
		And the native user sees the "Log In" screen within 2000 ms
		And the user enters a registered email address with a phone number
		And the user presses the "Continue" button
		And the "Enter Confirmation Code" screen becomes visible within 2000 ms
		And the user enters a valid confirmation code
		And the user presses the "Continue" button
		Then the user becomes authenticated within 3000 ms
		And the user returns to the <entry_point> entry point

		Examples:
			| entry_point |
			| Profile     |
			| Sell        |
			| Tickets     |

	# Manual: deterministic magic-link inbox fixtures aren't wired to the native harness.
	@manual
	@smoke
	@magiclink
	@p0
	Scenario Outline: Existing user logs in with magic link from protected native entry points
		Given the user is on the <entry_point> entry point
		When the user starts login from the protected action
		And the native user sees the "Log In" screen within 2000 ms
		And the user enters a registered email address without a phone number
		And the user presses the "Continue" button
		And the email sent modal becomes visible within 2000 ms
		And the user presses the "OKAY" button
		And the user opens the magic link from the inbox
		Then the user becomes authenticated within 3000 ms
		And the user returns to the <entry_point> entry point

		Examples:
			| entry_point |
			| Profile     |
			| Sell        |
			| Tickets     |

	@automation
	@smoke
	@p1
	Scenario: New user signs up from the Profile entry point
		Given the native user is on the Profile entry point
		When the native user starts login from the Profile protected action
		And the native user sees the "Log In" screen within 2000 ms
		And the native user enters a new email address
		And the native user presses the "Continue" button
		Then the native user becomes authenticated within 3000 ms
		And the native user returns to the Profile entry point

	# Manual: native disabled-button and validation selectors need stable app identifiers.
	@manual
	@p0
	Scenario Outline: Invalid email prevents native login submission
		Given the user is on the <entry_point> entry point
		When the user starts login from the protected action
		And the "Log In" screen becomes visible within 2000 ms
		And the user enters an invalid email address "<email>"
		Then the "Continue" button doesn't activate
		And the user remains on the "Log In" screen

		Examples:
			| entry_point | email          |
			| Profile     | invalid-email  |
			| Sell        | user@myapp. |
			| Tickets     | @example.com   |

	# Manual: deterministic SMS inbox and invalid-code fixtures aren't wired to the native harness.
	@manual
	@p0
	Scenario: Existing user enters invalid SMS confirmation code
		Given the user is on the Profile entry point
		When the user starts login from the protected action
		And the "Log In" screen becomes visible within 2000 ms
		And the user enters a registered email address with a phone number
		And the user presses the "Continue" button
		And the "Enter Confirmation Code" screen becomes visible within 2000 ms
		And the user enters an invalid confirmation code
		And the user presses the "Continue" button
		Then the "Invalid Code" error becomes visible within 1000 ms
		And the user remains on the "Enter Confirmation Code" screen

	# Manual: deterministic SMS inbox fixtures aren't wired to the native harness.
	@manual
	@p1
	Scenario: Existing user requests a replacement SMS confirmation code
		Given the user is on the Profile entry point
		When the user starts login from the protected action
		And the "Log In" screen becomes visible within 2000 ms
		And the user enters a registered email address with a phone number
		And the user presses the "Continue" button
		And the "Enter Confirmation Code" screen becomes visible within 2000 ms
		And the "Resend it" link becomes visible within 30000 ms
		And the user presses the "Resend it" link
		Then the "Didn't get a code? Retry in" timer becomes visible within 1000 ms

	# Manual: deterministic SMS and magic-link inbox fixtures aren't wired to the native harness.
	@manual
	@p1
	Scenario: Existing user switches from SMS OTP to magic link
		Given the user is on the Profile entry point
		When the user starts login from the protected action
		And the "Log In" screen becomes visible within 2000 ms
		And the user enters a registered email address with a phone number
		And the user presses the "Continue" button
		And the "Enter Confirmation Code" screen becomes visible within 2000 ms
		And the user presses the "Try another way" link
		And the email sent modal becomes visible within 2000 ms
		And the user presses the "OKAY" button
		And the user opens the magic link from the inbox
		Then the user becomes authenticated within 3000 ms

	# Manual: native login-screen close selectors need stable app identifiers.
	@manual
	@p1
	Scenario: User cancels native login before submitting email
		Given the user is on the Profile entry point
		When the user starts login from the protected action
		And the "Log In" screen becomes visible within 2000 ms
		And the user closes the "Log In" screen
		Then the user remains unauthenticated
		And the user sees the protected action again

	# Manual: native OTP-screen close selectors need stable app identifiers.
	@manual
	@p1
	Scenario: User cancels native login after requesting SMS code
		Given the user is on the Profile entry point
		When the user starts login from the protected action
		And the "Log In" screen becomes visible within 2000 ms
		And the user enters a registered email address with a phone number
		And the user presses the "Continue" button
		And the "Enter Confirmation Code" screen becomes visible within 2000 ms
		And the user closes the "Enter Confirmation Code" screen
		Then the user remains unauthenticated
		And the user sees the protected action again

	# Manual: deterministic native app relaunch and session-state controls aren't available in this harness.
	@manual
	@p1
	Scenario: User session persists after native app relaunch
		Given the user completes native login with SMS OTP
		And the user closes the app
		When the user reopens the app
		And the user goes to the Profile entry point
		Then the user remains authenticated
		And the user sees account profile controls

	# Manual: expired magic-link token control isn't available in the native harness.
	@manual
	@magiclink
	Scenario: Expired magic link keeps user unauthenticated
		Given the user requested a native login magic link
		And the magic link expired after 10 minutes
		When the user opens the expired magic link from the inbox
		Then the user remains unauthenticated
		And the user sees the "Log In" screen

	# Manual: deterministic native network controls aren't available in this harness.
	@manual
	Scenario: Network failure during native login keeps login recoverable
		Given the user is on the Profile entry point
		And the network connection becomes unavailable
		When the user starts login from the protected action
		And the user enters a registered email address with a phone number
		And the user presses the "Continue" button
		Then the user sees the "A network connection required to complete this task. Please connect to a Wi-Fi or data network." error within 5000 ms
		And the user sees the "Retry" button
		And the user remains unauthenticated
