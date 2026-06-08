@account
@e2e
@native
@ticket
Feature: Native App Ticket Help

	Background:
		Given the user completes authentication
		And the user is on the "Account" screen
		And the user is on the My Tickets page

	@automation
	@smoke
	Scenario: The user accesses the FAQ from ticket details
		And upcoming events exist for the user
		When the user opens the first upcoming ticket card
		And the user chooses the "Contact Us" button
		And the user chooses the "FAQ" button
		Then the FAQ screen appears
		And the user sees at least 3 FAQ entries

	@automation
	@smoke
	Scenario: The user performs a search operation in the FAQ screen
		And the user is on the FAQ screen
		When the user searches FAQ for "How do I get my tickets?"
		Then the user sees the tickets related FAQ entries

	@automation
	@smoke
	Scenario: The user chats with the DOT bot from ticket details
		And upcoming events exist for the user
		When the user opens the first ticket card under "Upcoming Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user chooses the "Contact Us" button
		And the user chooses the "Chat with us" button
		And the user sees the DOT bot screen
		And the user sees the question input field
