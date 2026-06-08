@checkout
@e2e
@automation
@web
Feature: Web purchase handoff before checkout

	Background:
		Given the user opens the the app website

	@smoke
	Scenario: Authenticated user reaches checkout from the buy route
		Given the user completed authentication
		When the user opens a valid buy route
		Then the purchase handoff page appears within 1000 ms
		And the user sees the selected event summary
		And the user sees the selected ticket summary
		And the purchase checkout page appears within 5000 ms

	@auth
	@smoke
	Scenario: Signed-out user sees the protected checkout guard
		Given the user hasn't signed in
		When the user opens a valid buy route
		Then the Log In page appears within 1000 ms
		And the user sees checkout protected copy
		And the user sees a way to continue after authentication

	@auth
	Scenario: User returns to the buy route after authentication
		Given the user hasn't signed in
		And the user opens a valid buy route
		When the user completes purchase handoff authentication
		Then the purchase handoff page appears within 1000 ms
		And the purchase checkout page appears within 5000 ms
		And the checkout page shows the selected event summary

	@smoke
	Scenario: Mobile transfer ticket asks for contact handoff details
		Given the user completed authentication
		And the user opens a mobile transfer buy route
		When the purchase handoff page appears within 1000 ms
		Then the user sees contact information handoff copy
		And the user sees the "Email" input field
		And the user sees the "Phone number" input field
		And the purchase handoff shows the "Continue" button

	Scenario: User completes contact handoff for mobile transfer ticket
		Given the user completed authentication
		And the user opens a mobile transfer buy route
		And the user sees contact information handoff copy
		When the user enters valid contact handoff details
		And the user submits the purchase handoff
		Then the purchase checkout page appears within 5000 ms
		And the checkout page shows the selected mobile transfer ticket

	Scenario: Mail delivery ticket asks for address handoff details
		Given the user completed authentication
		And the user opens a mail delivery buy route
		When the purchase handoff page appears within 1000 ms
		Then the user sees delivery address handoff copy
		And the user sees the street address, city, state, and ZIP code input fields
		And the purchase handoff shows the "Continue" button

	Scenario: User completes address handoff for mail delivery ticket
		Given the user completed authentication
		And the user opens a mail delivery buy route
		And the user sees delivery address handoff copy
		When the user enters valid delivery address handoff details
		And the user submits the purchase handoff
		Then the purchase checkout page appears within 5000 ms
		And the checkout page shows the selected mail delivery ticket

	@mlb
	@smoke
	Scenario: MLB ticket shows account collection alert
		Given the user completed authentication
		When the user opens an MLB buy route
		Then the purchase handoff page appears within 1000 ms
		And the user sees the MLB Account Information screen
		And the user sees the MLB Ballpark account note
		And the user sees the "MLB account email" input field

	@mlb
	Scenario: User completes MLB account handoff
		Given the user completed authentication
		And the user opens an MLB buy route
		And the user sees the MLB Account Information screen
		When the user enters valid MLB account handoff details
		And the user submits the purchase handoff
		Then the purchase checkout page appears within 5000 ms
		And the checkout page shows the Verified MLB Tickets badge

	@timing
	Scenario: Secure purchase loading transitions to checkout
		Given the user completed authentication
		When the user opens a valid buy route
		Then the user sees secure purchase loading copy within 1000 ms
		And the purchase checkout page appears within 5000 ms

	@error
	Scenario: Invalid buy route gives the user recovery choices
		When the user opens an invalid buy route
		Then the user sees the unavailable listing message within 1000 ms
		And the user sees a link back to Discover events within 1000 ms
		And the user sees related event recommendations within 1500 ms
