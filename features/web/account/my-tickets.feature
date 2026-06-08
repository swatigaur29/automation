@account
@e2e
@web
Feature: User tickets

	Background:
		Given the user completes authentication

	@automation
	@smoke
	Scenario: The user opens the account menu from the header and sees My Tickets
		Given the user starts from the Discover page for My Tickets
		When the user chooses the account menu button
		Then the user sees the account menu
		And the user sees the following menu options:
			| option_label |
			| My Tickets   |
			| My Account   |
			| Get the App  |
			| Log out      |

	@automation
	Scenario: The My Tickets page appears within 5 seconds
		Given the user starts from the Discover page for My Tickets
		When the user chooses "My Tickets" option from the account menu
		Then the My Tickets page appears within 5 seconds
		And the user sees the My Tickets page title
		And the user sees the sidebar navigation

	@automation
	Scenario: The My Tickets sidebar shows the correct elements
		Given the user is on the My Tickets page
		Then the user sees the "My Tickets" title in the sidebar
		And the user sees the signed-in email in the My Tickets sidebar
		And the user sees the "Upcoming" My Tickets navigation option
		And the "Upcoming" navigation option appears with green highlight
		And the "Upcoming" navigation option shows a ticket icon
		And the user sees the "Past" My Tickets navigation option
		And the "Past" navigation option shows a clock icon
		And the user sees the "Have A Question?" My Tickets navigation option
		And the "Have A Question?" navigation option shows a question mark icon
		And the user sees the "Log Out" My Tickets navigation option
		And the "Log Out" navigation option shows a logout icon

	Scenario Outline: The My Tickets page shows <tab_name> events
		Given the user is on the My Tickets page
		And <tab_name> events exist for the user
		When the user opens the "<tab_name>" tab
		Then the user sees at least 1 ticket card

		@automation
		@smoke
		Examples:
			| tab_name |
			| Upcoming |

		@manual
		Examples:
			| tab_name |
			| Past     |

	Scenario Outline: The user opens an <tab_name> event and goes to the Order Confirmation page
		Given <tab_name> events exist for the user
		And the user is on the My Tickets page
		And the user opens the "<tab_name>" tab
		When the user chooses the first ticket card
		Then the Order Confirmation page is visible within 10000 ms

		@automation
		@smoke
		Examples:
			| tab_name |
			| Upcoming |

		@manual
		Examples:
			| tab_name |
			| Past     |

	@automation
	@smoke
	Scenario Outline: The My Tickets page shows an empty state for <tab_name> events
		Given the user is on the My Tickets page
		And the user doesn't have <tab_name> events
		When the user opens the "<tab_name>" tab
		Then the user sees the empty state message "You have no <tab_name> events."
		And the user sees the empty state icon with overlapping tickets
		And the user sees "Discover Events" call-to-action button

		Examples:
			| tab_name |
			| Upcoming |
			| Past     |

	@automation
	Scenario Outline: The user discovers events from the <tab_name> empty state
		Given the user is on the My Tickets page
		And the user doesn't have <tab_name> events
		And the user opens the "<tab_name>" tab
		When the user chooses "Discover Events" call-to-action button
		Then the Discover page is visible within 10000 ms

		Examples:
			| tab_name |
			| Upcoming |
			| Past     |

	@automation
	@smoke
	Scenario: The user goes to the Have A Question section
		Given the user is on the My Tickets page
		When the user chooses "Have A Question?" My Tickets navigation option
		Then the help center page is visible within 10000 ms

	# Logout has a dedicated logout feature file.
