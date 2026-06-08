# cspell:words favorited
@auth
@favorites
@login
@e2e
@web
Feature: Favorites Login Gate

	Background:
		Given the user opens the the app Web application

	@automation
	@smoke
	Scenario: Logged-out user pressing the heart icon on a home page event card sees the Never miss a beat modal
		Given the user isn't logged in
		When the user presses the heart icon on the seeded Popular Events event card
		Then the user sees the "Never miss a beat" heading within 2000 ms
		And the user sees the message "Sign up or log in to track your favorite events, performers, and venues." within 2000 ms
		And the user sees the "Continue With Email" button within 2000 ms
		And the user sees the "Dismiss Login" button within 2000 ms

	@automation
	@smoke
	Scenario: Logged-out user pressing the heart icon on a performer listing page sees the Never miss a beat modal
		Given the user isn't logged in
		And the user is on a performer listing page
		When the user presses the heart icon in the performer header
		Then the user sees the "Never miss a beat" heading within 2000 ms
		And the user sees the "Continue With Email" button within 2000 ms

	@automation
	Scenario: Logged-out user pressing the heart icon on a venue listing page sees the Never miss a beat modal
		Given the user isn't logged in
		And the user is on a venue listing page
		When the user presses the heart icon in the venue header
		Then the user sees the "Never miss a beat" heading within 2000 ms
		And the user sees the "Continue With Email" button within 2000 ms

	@automation
	Scenario: User dismisses the Never miss a beat modal and heart icon remains filled
		Given the user isn't logged in
		And the user is on a performer listing page
		When the user presses the heart icon in the performer header
		And the user presses the "Dismiss Login" button in the favorites login gate
		Then the heart icon in the performer header appears filled

	@automation
	Scenario: URL preserves pending favorite parameter after dismissing the Never miss a beat modal
		Given the user isn't logged in
		And the user is on a performer listing page
		When the user presses the heart icon in the performer header
		And the user presses the "Dismiss Login" button in the favorites login gate
		Then the page URL includes a "pendingFavorite" parameter

	@automation
	@smoke
	Scenario: New user creates an account through the Never miss a beat modal and the pending favorite applies
		Given the user isn't logged in
		And the user is on a performer listing page
		And the user presses the heart icon in the performer header
		When the user enters a new account email address
		And the user presses the "Continue With Email" button in the favorites login gate
		Then the user sees the "My Tickets" dropdown at the top right corner of the page within 2000 ms
		And the user sees the "Added to your Favorites!" toast message

	@automation
	@smoke
	Scenario: Existing user logs in through the Never miss a beat modal and the pending favorite applies
		Given the user possesses a the app account
		And the user isn't logged in
		And the user is on a performer listing page
		And the user presses the heart icon in the performer header
		When the user enters the existing account email address
		And the user presses the "Continue With Email" button in the favorites login gate
		And the user receives a confirmation code on the mobile
		And the user enters the confirmation code
		Then the user sees the "My Tickets" dropdown at the top right corner of the page within 2000 ms
		And the user sees the "Added to your Favorites!" toast message

	@automation
	@magiclink
	@smoke
	Scenario: Existing user without a phone number logs in via magic link through the Never miss a beat modal and the pending favorite applies
		Given the user possesses a the app account
		And the user doesn't have a phone number added to the account
		And the user isn't logged in
		And the user is on a performer listing page
		And the user presses the heart icon in the performer header
		When the user enters the existing account email address
		And the user presses the "Continue With Email" button in the favorites login gate
		And the user receives a magic link on the email inbox
		And the user presses the magic link received on the email inbox
		Then the user sees the "My Tickets" dropdown at the top right corner of the page within 2000 ms
		And the user sees the "Added to your Favorites!" toast message

	@automation
	Scenario: Existing user's favorites remain intact after logging in through the Never miss a beat modal
		Given the user possesses a the app account
		And the user holds existing favorite items
		And the user isn't logged in
		And the user is on a performer listing page
		And the user presses the heart icon in the performer header
		When the user enters the existing account email address
		And the user presses the "Continue With Email" button in the favorites login gate
		And the user receives a confirmation code on the mobile
		And the user enters the confirmation code
		And the user chooses "My Favorites" from the account menu
		Then the user arrives at the My Favorites page
		And the user sees the "My Tickets" dropdown at the top right corner of the page within 2000 ms
		And the previously favorited items appear on the My Favorites page
