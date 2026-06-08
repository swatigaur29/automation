@notifications
@web
Feature: Web SMS opt-in

	@p1
	@automation
	Scenario: SMS alerts page presents the opt-in form
		Given the user visits the SMS alerts page at "/notifications/sms-alerts"
		Then the user sees the SMS alerts heading
		And the user sees the email input field
		And the user sees the phone number input field
		And the user sees the SMS alerts "Sign Up" button

	@p1
	@automation
	Scenario Outline: SMS alerts page rejects invalid contact details
		Given the user visits the SMS alerts page at "/notifications/sms-alerts"
		When the user submits SMS alerts contact details:
			"""
			Email Address: <email_address>
			Phone Number: <phone_number>
			"""
		Then the user sees the inline error message "<expected_error_message>" within 750 ms
		And the user remains on the SMS alerts page

		Examples:
			| email_address        | phone_number   | expected_error_message             |
			|                      | (707) 563-1267 | Enter an email address             |
			| sms.alerts           | (707) 563-1267 | Please enter a valid email address |
			| qa.sms@example.test  |                | Enter a phone number               |
			| qa.sms@example.test  | 707            | Please enter a valid phone number  |

	@smoke
	@p1
	@automation
	Scenario: User opts in to SMS alerts with valid contact details
		Given the user visits the SMS alerts page at "/notifications/sms-alerts"
		When the user submits SMS alerts contact details:
			"""
			Email Address: qa.sms@example.test
			Phone Number: (707) 563-1267
			"""
		Then the user sees the SMS alerts success message within 1000 ms
		And SMS alerts preference appears opted in for "qa.sms@example.test"

	@p2
	@automation
	Scenario: SMS alerts page handles subscription failure
		Given the user visits the SMS alerts page at "/notifications/sms-alerts"
		And SMS alert subscription is unavailable
		When the user submits SMS alerts contact details:
			"""
			Email Address: qa.sms@example.test
			Phone Number: (707) 563-1267
			"""
		Then the user sees the SMS alerts error message within 1000 ms
		And the user remains on the SMS alerts page

	@mobile-web
	@p2
	@automation
	Scenario: Mobile web SMS alerts deep link opens the opt-in page
		Given the user opens the SMS alerts deep link on mobile web
		Then the user arrives on the SMS alerts page within 1000 ms
		And the user sees the email input field within 1000 ms
		And the user sees the phone number input field within 1000 ms

	@mobile-web
	@p2
	@automation
	Scenario: Mobile web SMS alerts sign-up preserves campaign attribution
		Given the user opens the SMS alerts deep link on mobile web
		And the SMS alerts deep link includes "utm_campaign=mobile-web-sms-alerts"
		When the user submits SMS alerts contact details:
			"""
			Email Address: qa.mobile.sms@example.test
			Phone Number: (707) 563-1268
			"""
		Then the user sees the SMS alerts success message within 1000 ms
		And the SMS alerts page URL includes "utm_campaign=mobile-web-sms-alerts"

	@p2
	@automation
	Scenario: Signed-in user sees profile contact details on SMS alerts page
		Given the user signs in for SMS alerts
		And the user profile includes:
			"""
			Email Address: qa.profile.sms@example.test
			Phone Number: (707) 563-1269
			"""
		When the user visits the SMS alerts page at "/notifications/sms-alerts"
		Then the user sees "Email Address" input field pre-filled with "qa.profile.sms@example.test" within 1000 ms
		And the user sees "Phone Number" input field pre-filled with "(707) 563-1269" within 1000 ms
