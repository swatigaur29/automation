# cspell:words favorited favoriting unfavorites unfavoriting
@account
@favorites
@e2e
@web
Feature: My Favorites Management

	Background:
		Given the user signs in for favorites testing

	@automation
	@smoke
	Scenario: User favorites an event from the Popular Events carousel on the home page
		Given the user opens the home page
		When the user presses the heart icon on the seeded Popular Events event card
		Then the user sees the "Added to your Favorites!" toast message

	@automation
	@smoke
	Scenario: User favorites a performer from the Top Artists carousel on the home page
		Given the user opens the home page
		When the user presses the heart icon on the seeded Top Artists performer card
		Then the user sees the "Added to your Favorites!" toast message

	@automation
	@smoke
	Scenario: User favorites a performer from the performer listing page
		Given the user is on a performer listing page
		When the user presses the heart icon in the performer header
		Then the user sees the "Added to your Favorites!" toast message

	@automation
	@smoke
	Scenario: User favorites a venue from the venue listing page
		Given the user is on a venue listing page
		When the user presses the heart icon in the venue header
		Then the user sees the "Added to your Favorites!" toast message

	@manual
	Scenario: Expired event doesn't show the heart icon on the event detail page
		Given the user is on an expired event detail page
		Then the heart icon isn't visible in the event detail header

	@automation
	Scenario: Heart icon appears filled after favoriting a performer
		Given the user is on a performer listing page
		When the user presses the heart icon in the performer header
		Then the heart icon in the performer header appears filled

	@automation
	Scenario: User unfavorites a performer by pressing the filled heart icon
		Given the user previously favorited a performer
		And the user is on that performer listing page
		When the user presses the filled heart icon in the performer header
		Then the heart icon in the performer header appears unfilled

	@automation
	@smoke
	Scenario: Your Favorites carousel appears on the home page after favoriting
		Given the user previously favorited at least one item
		When the user opens the home page
		Then the My Favorites home heading "Your Favorites" is visible

	@automation
	Scenario: Your Favorites carousel is absent when user holds no favorites
		Given the user holds no favorited items
		When the user opens the home page
		Then the My Favorites home heading "Your Favorites" isn't visible

	@automation
	Scenario: Your Favorites carousel shows the favorited item card
		Given the user previously favorited an event
		When the user opens the home page
		Then the "Your Favorites" section shows at least one card matching the favorited event

	@automation
	Scenario: Your Favorites carousel shows a favorited performer card
		Given the user previously favorited a performer
		And the user holds no favorited events
		When the user opens the home page
		Then the "Your Favorites" section shows at least one card matching the favorited performer

	@automation
	Scenario: Your Favorites carousel doesn't show favorited venues
		Given the user previously favorited a venue
		And the user holds no favorited events
		And the user holds no favorited performers
		When the user opens the home page
		Then the My Favorites home heading "Your Favorites" isn't visible

	@automation
	@smoke
	Scenario: User arrives at My Favorites page from the account menu
		Given the user opens the home page
		When the user chooses "My Favorites" from the account menu
		Then the user arrives at the My Favorites page
		And the page title includes "My Favorites | the app"

	@automation
	Scenario: User arrives at My Favorites page from the Your Favorites carousel SEE ALL link
		Given the user previously favorited at least one item
		And the user opens the home page
		When the user presses the "SEE ALL" link in the "Your Favorites" section
		Then the user arrives at the My Favorites page

	@automation
	Scenario: User arrives at an event detail page by pressing a card in the Your Favorites carousel
		Given the user previously favorited at least one event
		And the user opens the home page
		When the user presses the favorited event card in the "Your Favorites" section
		Then the user arrives at the event detail page

	@automation
	@smoke
	Scenario: My Favorites page shows three tabs
		Given the user is on the My Favorites page
		Then the "Events" tab is visible
		And the "Performers" tab is visible
		And the "Venues" tab is visible

	@automation
	Scenario: My Favorites Events tab shows favorited event card details
		Given the user previously favorited at least one event
		And the user is on the My Favorites page
		When the user presses the "Events" tab
		Then at least one event card appears in the Events tab
		And each event card shows a thumbnail, event name, date, venue, and get-in price

	@automation
	Scenario: My Favorites Performers tab shows favorited performer card details
		Given the user previously favorited at least one performer
		And the user is on the My Favorites page
		When the user presses the "Performers" tab
		Then at least one performer card appears in the Performers tab
		And each performer card shows a thumbnail, performer name, and total number of events

	@automation
	Scenario: My Favorites Venues tab shows favorited venue card details
		Given the user previously favorited at least one venue
		And the user is on the My Favorites page
		When the user presses the "Venues" tab
		Then at least one venue card appears in the Venues tab
		And each venue card shows a thumbnail, venue name, and venue location

	@automation
	@smoke
	Scenario: My Favorites page shows Events tab empty state by default when user holds no favorites
		Given the user holds no favorited items
		When the user is on the My Favorites page
		Then the "Events" tab is active
		And the user sees the message "You're not tracking any events… yet!"

	@automation
	Scenario: My Favorites Events tab shows empty state when the user holds only non-event favorites
		Given the user holds no favorited events
		And the user previously favorited at least one performer or venue
		And the user is on the My Favorites page
		When the user presses the "Events" tab
		Then the user sees the message "You're not tracking any events… yet!"

	@automation
	Scenario: My Favorites Performers tab shows empty state when the user holds no favorited performers
		Given the user holds no favorited performers
		And the user is on the My Favorites page
		When the user presses the "Performers" tab
		Then the user sees the message "You're not tracking any performers… yet!"

	@automation
	Scenario: My Favorites Venues tab shows empty state when the user holds no favorited venues
		Given the user holds no favorited venues
		And the user is on the My Favorites page
		When the user presses the "Venues" tab
		Then the user sees the message "You're not tracking any venues… yet!"

	@automation
	Scenario: Pressing the empty state on the My Favorites Events tab takes the user to the home page
		Given the user holds no favorited events
		And the user is on the My Favorites page
		When the user presses the "Events" tab
		And the user presses the empty state call-to-action
		Then the user arrives at the home page

	@automation
	Scenario: User unfavorites an event from the My Favorites Events tab
		Given the user previously favorited at least one event
		And the user is on the My Favorites page
		And the user is on the Events tab
		When the user presses the filled heart icon on an event card
		Then the event card disappears from the Events tab

	@automation
	Scenario: My Favorites Events tab shows empty state after unfavoriting the last event
		Given the user previously favorited exactly one event
		And the user is on the My Favorites page
		And the user is on the Events tab
		When the user presses the filled heart icon on the event card
		Then the user sees the message "You're not tracking any events… yet!"

	@automation
	Scenario: User unfavorites a performer from the My Favorites Performers tab
		Given the user previously favorited at least one performer
		And the user is on the My Favorites page
		And the user is on the Performers tab
		When the user presses the filled heart icon on a performer card
		Then the performer card disappears from the Performers tab

	@automation
	Scenario: My Favorites Performers tab shows empty state after unfavoriting the last performer
		Given the user previously favorited exactly one performer
		And the user is on the My Favorites page
		When the user presses the "Performers" tab
		And the user presses the filled heart icon on the performer card
		Then the user sees the message "You're not tracking any performers… yet!"

	@automation
	Scenario: User unfavorites a venue from the My Favorites Venues tab
		Given the user previously favorited at least one venue
		And the user is on the My Favorites page
		When the user presses the "Venues" tab
		And the user presses the filled heart icon on a venue card
		Then the venue card disappears from the Venues tab

	@automation
	Scenario: My Favorites Venues tab shows empty state after unfavoriting the last venue
		Given the user previously favorited exactly one venue
		And the user is on the My Favorites page
		When the user presses the "Venues" tab
		And the user presses the filled heart icon on the venue card
		Then the user sees the message "You're not tracking any venues… yet!"

	@automation
	Scenario: User arrives at an event detail page from the My Favorites Events tab
		Given the user previously favorited at least one event
		And the user is on the My Favorites page
		When the user presses the "Events" tab
		And the user presses the favorited event card
		Then the user arrives at the event detail page

	@automation
	Scenario: User arrives at a performer listing page from the My Favorites Performers tab
		Given the user previously favorited at least one performer
		And the user is on the My Favorites page
		When the user presses the "Performers" tab
		And the user presses the favorited performer card
		Then the user arrives at the performer listing page

	@automation
	Scenario: User arrives at a venue listing page from the My Favorites Venues tab
		Given the user previously favorited at least one venue
		And the user is on the My Favorites page
		When the user presses the "Venues" tab
		And the user presses the favorited venue card
		Then the user arrives at the venue listing page
