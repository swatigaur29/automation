@account
@e2e
@native
@ticket
Feature: Native App Ticket Sections

	Background:
		Given the user completes authentication
		And the user is on the "Account" screen
		And the user is on the My Tickets page

	@automation
	@smoke
	Scenario: The user sees "Manage RSVP" button for RSVP-eligible events
		And upcoming events exist for the user
		And the event is RSVP-eligible
		When the user opens the first ticket card under "Upcoming Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user sees the "Manage RSVP" button

	@automation
	@smoke
	Scenario: The user doesn't see "Manage RSVP" button for non-RSVP events
		Given upcoming events exist for the user
		And the event isn't RSVP-eligible
		When the user opens the first ticket card under "Upcoming Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user doesn't see the "Manage RSVP" button

	@automation
	@smoke
	Scenario: The user interacts with "Manage RSVP" button
		Given upcoming events exist for the user
		And the event is RSVP-eligible
		When the user opens the first ticket card under "Upcoming Events"
		And the user sees the "Manage RSVP" button
		And the user chooses the "Manage RSVP" button
		Then the RSVP management screen appears

	@automation
	@smoke
	Scenario: The user sees release gate cards after purchase
		Given the user completes checkout with a delivered ticket
		When the Order Confirmation page appears within 1000 ms
		Then the user sees the delivery progress card
		And the user sees the view tickets card
		And the user sees the receipt card
		And the user sees the help card
		And the user sees the venue card

	@automation
	@smoke
	Scenario: The user sees release gate cards when returning from My Tickets
		Given upcoming events exist for the user with a delivered ticket
		When the user opens the first ticket card under "Upcoming Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user sees the delivery progress card
		And the user sees the view tickets card
		And the user sees the receipt card
		And the user sees the help card
		And the user sees the venue card

	@automation
	@smoke
	Scenario: The user opens delivery progress from Order Confirmation
		Given upcoming events exist for the user
		And the ticket delivery is in progress with transfer pending acceptance
		When the user opens the first ticket card under "Upcoming Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user chooses the delivery progress card
		And the user sees the ticket delivery progress details

	@automation
	@smoke
	Scenario: The user opens the view tickets card from Order Confirmation
		Given upcoming events exist for the user with a delivered ticket
		When the user opens the first ticket card under "Upcoming Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user chooses the view tickets card
		And the user sees the ticket access screen

	@automation
	@smoke
	Scenario: The user opens the venue card from Order Confirmation
		Given upcoming events exist for the user
		When the user opens the first ticket card under "Upcoming Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user chooses the venue card
		And the venue detail screen appears within 5000 ms
		And the user sees upcoming events for the venue

	@automation
	@smoke
	Scenario: The user doesn't see purchase-only actions for past events
		Given past events exist for the user
		When the user opens the first ticket card under "Past Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user doesn't see the view tickets card
		And the user doesn't see the add more tickets card
		And the user doesn't see the sell tickets card

	@automation
	@smoke
	Scenario: The user accesses the Give $5, Get $5 section
		Given upcoming events exist for the user
		When the user opens the first ticket card under "Upcoming Events"
		And the user sees the "Give $5, Get $5" section
		And the user chooses the share button in the "Give $5, Get $5" section
		And the user sees the unique referral name shown as a clickable element
		And the user chooses the unique referral name button
		Then the referral page header appears within 5000 ms
		And the referral code element appears within 5000 ms

	@automation
	@smoke
	Scenario: The user adds more tickets from ticket details
		Given upcoming events exist for the user
		When the user opens the first ticket card under "Upcoming Events"
		And the user sees the "Need extra ticket?" section
		And the user chooses the "ADD MORE" button
		Then the event title appears on the event details screen within 5000 ms
		And the user sees the "Buy Tickets" button on the event details screen within 5000 ms

	@automation
	@smoke
	Scenario: The user sees BetMGM section for metro-based events
		Given upcoming events exist for the user
		When the user opens the first ticket card under "Upcoming Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user sees the "BetMGM" section

	@automation
	@smoke
	Scenario: The user doesn't see BetMGM section for non-metro events
		Given upcoming events exist for the user
		And the event isn't a metro-based event
		When the user opens the first ticket card under "Upcoming Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user doesn't see the "BetMGM" section

	@automation
	@smoke
	Scenario: The user sees "Need a Parking PASS?" section for eligible performers
		Given upcoming events exist for the user
		And the event performer is eligible for parking passes
		When the user opens the first ticket card under "Upcoming Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user sees the "Need a Parking PASS?" section

	@automation
	@smoke
	Scenario: The user doesn't see "Need a Parking PASS?" section for non-eligible performers
		Given upcoming events exist for the user
		And the event performer isn't eligible for parking passes
		When the user opens the first ticket card under "Upcoming Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user doesn't see the "Need a Parking PASS?" section

	@automation
	@smoke
	Scenario: The user interacts with "Need a Parking PASS?" section
		Given upcoming events exist for the user
		And the event performer is eligible for parking passes
		When the user opens the first ticket card under "Upcoming Events"
		And the user sees the "Need a Parking PASS?" section
		And the user chooses the "Find Parking" button in the "Need a Parking PASS?" section
		Then the parking PASS event screen appears within 5000 ms

	@automation
	@smoke
	Scenario: The user sees "Don't miss out" section for eligible events
		Given upcoming events exist for the user
		And the event is eligible for the "Don't miss out" section
		When the user opens the first ticket card under "Upcoming Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user sees the "Don't miss out" section

	@automation
	@smoke
	Scenario: The user doesn't see "Don't miss out" section for non-eligible events
		Given upcoming events exist for the user
		And the event isn't eligible for the "Don't miss out" section
		When the user opens the first ticket card under "Upcoming Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user doesn't see the "Don't miss out" section

	@automation
	@smoke
	Scenario: The user interacts with "Don't miss out" section
		Given upcoming events exist for the user
		And the event is eligible for the "Don't miss out" section
		When the user opens the first ticket card under "Upcoming Events"
		And the user sees the "Don't miss out" section
		And the user chooses the action button in the "Don't miss out" section
		Then the user arrives at the related event or promotion detail screen

	@automation
	@smoke
	Scenario: The user sees "Plans Change? Sell your tickets fast" section for eligible upcoming events
		Given upcoming events exist for the user
		And the event performer is eligible for ticket resale
		When the user opens the first ticket card under "Upcoming Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user sees the "Plans Change? Sell your tickets fast" section

	@automation
	@smoke
	Scenario: The user doesn't see "Plans Change? Sell your tickets fast" section for non-eligible events
		Given upcoming events exist for the user
		And the event performer isn't eligible for ticket resale
		When the user opens the first ticket card under "Upcoming Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user doesn't see the "Plans Change? Sell your tickets fast" section

	@automation
	@smoke
	Scenario: The user doesn't see "Plans Change? Sell your tickets fast" section for past events
		Given past events exist for the user
		When the user opens the first ticket card under "Past Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user doesn't see the "Plans Change? Sell your tickets fast" section

	@automation
	@smoke
	Scenario: The user interacts with "Plans Change? Sell your tickets fast" section
		Given upcoming events exist for the user
		And the event performer is eligible for ticket resale
		When the user opens the first ticket card under "Upcoming Events"
		And the user sees the "Plans Change? Sell your tickets fast" section
		And the user chooses the action button in the "Plans Change? Sell your tickets fast" section
		Then the ticket resale screen appears within 5000 ms
		And the ticket listing form appears within 5000 ms

	@automation
	@smoke
	Scenario: The user sees "Resale in progress" section when the user lists a ticket
		Given upcoming events exist for the user
		And the user lists the ticket as <resale_status>
		When the user opens the first ticket card under "Upcoming Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user sees the "Resale in progress or complete" section

	@automation
	@smoke
	Scenario: The user doesn't see "Resale in progress" section when the user doesn't list the ticket
		Given upcoming events exist for the user
		And the user doesn't list the ticket for resale
		When the user opens the first ticket card under "Upcoming Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user doesn't see the "Resale in progress or complete" section

	@automation
	Scenario: The user sees the "Have a Question?" section
		Given upcoming events exist for the user
		When the user opens the first ticket card under "Upcoming Events"
		Then the Order Confirmation page appears within 1000 ms
		And the user sees the "Have a Question?" section
		And the user chooses the "Have a Question?" button
		And the user sees the Help Center screen
