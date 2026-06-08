@sell
@e2e
@native
@payout
Feature: Add Payout Email and Account Collection

	Background:
		Given the native user is on the mobile app
		And the native user completes authentication
		And the native user opens the sell tab

	@automation
	@smoke
	Scenario: User opens the native payout email listing-flow scaffold
		When the native user presses the Add Tickets button
		Then the native user sees the Eligible Tickets sheet

	# Manual: deterministic eligible-ticket and payout email fixtures aren't seeded.
	@manual
	Scenario: PayPal email screen shows PayPal logo with email input
		Given the native user is on the payout email step of the listing flow
		Then the native user sees the PayPal logo
		And the native user sees the PayPal Email input field

	# Manual: deterministic eligible-ticket and payout email fixtures aren't seeded.
	@smoke
	@manual
	Scenario Outline: User enters email to toggle "Continue" button state
		Given the native user is on the payout email step of the listing flow
		When the native user enters "<email>" in the PayPal Email input field
		Then the native user sees the Continue button <button_state>

		Examples:
			| email               | button_state    |
			| seller@example.com  | become active   |
			| buyer@test.org      | become active   |
			| invalid-email       | appear disabled |
			| @no-local-part.com  | appear disabled |

	# Manual: deterministic eligible-ticket, payout email, and suggestion fixtures aren't seeded.
	@manual
	Scenario Outline: Email suggestion appears for likely typos
		Given the native user is on the payout email step of the listing flow
		When the native user enters "<typo_email>" in the PayPal Email input field
		Then the native user sees the email suggestion "<suggested_email>"

		Examples:
			| typo_email          | suggested_email    |
			| seller@gmial.com    | seller@gmail.com   |
			| buyer@yaho.com      | buyer@yahoo.com    |

	# Manual: deterministic eligible-ticket, payout email, and suggestion fixtures aren't seeded.
	@manual
	Scenario: User accepts email suggestion
		Given the native user is on the payout email step of the listing flow
		And the native user enters "seller@gmial.com" in the PayPal Email input field
		And the native user sees the email suggestion "seller@gmail.com"
		When the native user presses the email suggestion
		Then the native user sees the PayPal Email input field update to "seller@gmail.com"
		And the native user sees the Continue button become active

	# Manual: deterministic eligible-ticket, payout email, and account collection fixtures aren't seeded.
	@manual
	Scenario: Account collection screen pre-populates existing email, phone
		Given the native user is on the payout email step of the listing flow
		And the native user owns an existing email on file
		And the native user owns an existing phone number on file
		When the native user opens the account collection screen
		Then the native user sees the Email input field pre-populated with the existing email
		And the native user sees the Phone Number input field pre-populated with the existing phone number

	# Manual: deterministic eligible-ticket, payout email, and account collection fixtures aren't seeded.
	@smoke
	@manual
	Scenario Outline: User enters account info to enable "List Tickets" button
		Given the native user is on the payout email step of the listing flow
		When the native user opens the account collection screen
		And the native user enters "<email>" in the Email input field
		And the native user enters "<phone>" in the Phone Number input field
		And the native user presses the Seller Agreement checkbox
		Then the native user sees the List Tickets button become active

		Examples:
			| email                | phone        |
			| seller@example.com   | +1234567890  |
			| reseller@test.org    | +1987654321  |

	# Manual: deterministic eligible-ticket, payout email, and account collection fixtures aren't seeded.
	@manual
	Scenario: "List Tickets" button disabled until all fields valid with agreement checked
		Given the native user is on the payout email step of the listing flow
		When the native user opens the account collection screen
		And the native user enters "seller@example.com" in the Email input field
		And the native user enters "+1234567890" in the Phone Number input field
		Then the native user sees the List Tickets button appear disabled
		And the native user presses the Seller Agreement checkbox
		And the native user sees the List Tickets button become active

	# Manual: deterministic eligible-ticket, payout email, account collection, and disposable listing fixtures aren't seeded.
	@smoke
	@manual
	Scenario: User successfully lists tickets to see success alert
		Given the native user is on the payout email step of the listing flow
		When the native user opens the account collection screen
		And the native user enters the required listing information:
			"""
			Email: seller@example.com
			Phone Number: +1234567890
			"""
		And the native user presses the Seller Agreement checkbox
		And the native user presses the List Tickets button
		Then the native user sees the listing success alert:
			"""
			Your tickets are now listed for sale.
			"""

	# Manual: deterministic eligible-ticket, payout email, account collection, service failure, and disposable listing fixtures aren't seeded.
	@manual
	Scenario: Service failure during listing shows error alert
		Given the native user is on the payout email step of the listing flow
		When the native user opens the account collection screen
		And the native user enters the required listing information:
			"""
			Email: seller@example.com
			Phone Number: +1234567890
			"""
		And the native user presses the Seller Agreement checkbox
		And the native user's next listing submission fails
		And the native user presses the List Tickets button
		Then the native user sees the listing error alert:
			"""
			Something went wrong. Please try again.
			"""
