@e2e
@web
@mobile-web
@home
@filters
Feature: Mobile web home screen category filters

	Background:
		Given the user opens the mobile web Home Feed
		And the mobile web Home Feed appears within 5 seconds

	@automation
	@smoke
	Scenario Outline: Mobile web category tab switch updates event feed
		When the mobile web user presses the "<category>" tab
		Then the event feed refreshes within 5000 ms
		And the "<category>" category feed shows visible events
		And at least one event appears

		Examples:
			| category |
			| Sports   |
			| Music    |
			| Shows    |

	@automation
	Scenario: Mobile web active category tab shows selected state
		When the mobile web user presses the "Music" tab
		Then the Music tab appears as the active tab
		And the Sports tab appears as an inactive tab
		And the Shows tab appears as an inactive tab

	@automation
	Scenario: Mobile web category selection remains after returning home
		Given the mobile web user presses the "Sports" tab
		And the user opens the Event details screen
		When the user returns to the Home screen
		Then the Sports tab remains selected
		And the "Sports" category feed shows visible events

	@automation-pending
	@edge
	Scenario Outline: Mobile web empty category feed shows empty state
		Given the "<category>" category returns no events
		When the mobile web user presses the "<category>" tab
		Then the user sees the category empty state
		And the event feed shows no events

		Examples:
			| category |
			| Sports   |
			| Music    |

	@automation-pending
	@error
	Scenario: Mobile web category feed error shows recovery path
		Given the "Sports" category feed fails
		When the mobile web user presses the "Sports" tab
		Then an error message appears within 5000 ms
		And the retry control appears

	@automation-pending
	@error
	@retry
	Scenario: Mobile web category feed retry recovers after failure
		Given the "Sports" category feed failed
		And an error message appears
		And the retry control appears
		When the user presses the retry control
		Then the event feed refreshes within 5000 ms
		And at least one event appears
