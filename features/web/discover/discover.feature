# cspell:words Byrne
@discovery
@e2e
@web
Feature: Discover Page Functionality

	Background:
		Given the user opens the the app Web application

	@automation
	@smoke
	Scenario: Home page renders successfully with all key elements on desktop application
		When the user visits the home page
		Then the page title includes "the app" within 2000 ms
		And the the app logo is visible
		And the "Log In" button is visible
		And the main navigation menu is visible
		And the search box with placeholder "Search team, artist or venue" is visible
		And the heading "Find your next great experience." is visible
		And the text "Sports · Music · Shows" is visible
		And the metro selector dropdown is visible

	@automation
	@smoke
	@mobile-web
	Scenario: Home page renders successfully with all key elements on mobile application
		When the user visits the home page
		Then the page title includes "the app" within 2000 ms
		And the the app logo is visible
		And the the app Guarantee icon is visible
		And the hamburger menu button is visible
		And the search box with placeholder "Search team, artist or venue" is visible
		And the heading "Find your next great experience." is visible
		And the metro selector dropdown is visible

	@automation
	@smoke
	Scenario: Navigation menu shows all categories on desktop application
		Given the user is on the home page
		Then the navigation menu includes the following items:
			| Sports   |
			| Music    |
			| Comedy   |
			| Theater  |
			| Cities   |
			| Venues   |

	@automation
	@smoke
	@mobile-web
	Scenario: Navigation menu shows all categories on mobile application
		Given the user is on the home page
		When the user presses the hamburger menu button
		Then the navigation menu includes the following items:
			| Sports   |
			| Music    |
			| Comedy   |
			| Theater  |
			| Cities   |
			| Venues   |

	@automation
	@smoke
	Scenario: Popular Events section appears
		Given the user is on the home page
		Then the heading "Popular Events in" is visible
		And the metro selector button is visible
		And the "Previous items" button is visible
		And the "Next items" button is visible
		And at least one event card appears in the Popular Events section
		And each event card shows event name, date, venue, and price

	@automation
	@smoke
	Scenario: Teams Nearby section appears
		Given the user is on the home page
		Then the heading "Teams Nearby" is visible
		And at least one team card appears
		And each team card shows team name

	@automation
	@smoke
	Scenario: Top Artists section appears
		Given the user is on the home page
		Then the heading "Top Artists" is visible
		And the "Previous items" button is visible
		And the "Next items" button is visible
		And at least one artist card appears
		And each artist card shows artist name, next event date, venue, and event count

	@automation
	@smoke
	Scenario: Must See Events section appears
		Given the user is on the home page
		Then the user sees that section:
		"""
		Can't Miss Events
		"""
		And at least one featured event card appears
		And each featured event card shows event type, artist name, tour name, and "Get Tickets" button

	@automation
	@smoke
	@mobile-web
	Scenario: Recently Viewed Events section appears
		Given the user viewed at least one event
		And the user is on the home page
		Then the heading "Recently Viewed" is visible
		And the "Previous items" button is visible
		And the "Next items" button is visible
		And at least one event card appears
		And at least one event card matches a previously viewed event

	@automation
	@smoke
	Scenario: Events Under $50 section appears
		Given the user is on the home page
		Then the heading "Events Under $50" is visible
		And the "Previous items" button is visible
		And the "Next items" button is visible
		And at least one event card appears
		And each event card shows price less than $50

	@automation
	@smoke
	Scenario: This Weekend section appears
		Given the user is on the home page
		Then the heading "This Weekend" is visible
		And the "Previous items" button is visible
		And the "Next items" button is visible
		And at least one weekend event card appears
		And each event card falls within the weekend date range

	@automation
	@smoke
	Scenario: Categories section appears
		Given the user is on the home page
		Then the heading "Categories" is visible
		And the following category links are visible:
			| NFL Football      |
			| NBA Basketball   |
			| MLB Baseball     |
			| NHL Hockey       |
			| Concerts         |
			| NCAA Football    |
			| Comedy           |
			| NCAA Basketball  |

	@automation
	Scenario: Reasons to love the app section appears
		Given the user is on the home page
		Then the heading "Reasons to love the app" is visible
		And the text "More saving, more fun." is visible
		And the "No Hidden Fees" feature card is visible
		And the "Lowest Price Guarantee" feature card is visible
		And the "Zone Deals" feature card is visible

	@automation
	Scenario: Testimonials section appears
		Given the user is on the home page
		Then the heading "See what fans like you are saying." is visible
		And the text "500K+ happy fans. Millions of tickets sold. Only one the app." is visible
		And at least one testimonial card appears
		And each testimonial shows star rating, title, and review text

	@automation
	@smoke
	Scenario: Get the the app App section appears
		Given the user is on the home page
		Then the heading "Get the the app App" is visible
		And the phone number input field is visible
		And the "Get the the app app on the Apple App Store" link is visible
		And the "Get the the app app on Google Play" link is visible

	@automation
	@smoke
	Scenario: Footer links appear
		Given the user is on the home page
		Then the footer section is visible
		And the "Hot Sports" section links are visible
		And the "Hot Concerts" section links are visible
		And the "Hot Metros" section links are visible
		And the "Social" section links are visible
		And the "Company" section links are visible
		And the "Policies" section links are visible
		And the copyright text is visible

	@automation
	Scenario: User navigates using Popular Events carousel
		Given the user is on the home page
		And the user captures the event card titles in the Popular Events section
		When the user presses the "Next items" button in the Popular Events section
		Then the event card titles in the Popular Events section are different from the captured titles
		And the user presses the "Previous items" button in the Popular Events section
		And the event card titles in the Popular Events section match the captured titles

	@automation
	Scenario: User navigates using Top Artists carousel
		Given the user is on the home page
		And the user captures the artist card names in the Top Artists section
		When the user presses the "Next items" button in the Top Artists section
		Then the artist card names in the Top Artists section are different from the captured names
		And the user presses the "Previous items" button in the Top Artists section
		And the artist card names in the Top Artists section match the captured names

	@automation
	Scenario: User presses event card from Popular Events
		Given the user is on the home page
		When the user presses the first event card in the Popular Events section
		Then the user arrives at the event detail page

	@automation
	Scenario: User presses team from Teams Nearby
		Given the user is on the home page
		When the user presses the first team card in the Teams Nearby section
		Then the user arrives at the team's performer page

	@automation
	Scenario: User presses artist from Top Artists
		Given the user is on the home page
		When the user presses the first artist card in the Top Artists section
		Then the user arrives at the artist's performer page

	@automation
	Scenario: User presses category link
		Given the user is on the home page
		When the user presses the "NFL Football" category link
		Then the user arrives at the NFL Football category page

	@automation
	Scenario: User changes metro area in Popular Events
		Given the user is on the home page
		When the user presses the metro selector button
		Then the metro selector menu is visible
		And the user chooses a different metro area from the menu
		And the Popular Events section heading includes the selected metro area name
		And the event cards in the Popular Events section refresh with new content

	@automation
	@smoke
	Scenario Outline: User navigates from main navigation menu
		Given the user is on the home page
		When the user presses the "<navigation_item>" nav button
		Then the user sees the "<navigation_item>" sub navigation menu items

		Examples:
			| navigation_item |
			| Sports          |
			| Music           |
			| Comedy          |
			| Theater         |
			| Cities          |
			| Venues          |

	@automation
	@smoke
	Scenario Outline: User chooses a category from navigation menu
		Given the user is on the home page
		When the user presses the "<navigation_item>" button in the main navigation menu
		And the user chooses the "<option>" option from the list
		Then the user arrives at the "<page_type>" page for "<option>"
		And the page heading includes "<option>"

		Examples:
			| navigation_item | option                | page_type |
			| Sports          | Dallas Cowboys        | performer |
			| Music           | David Byrne           | performer |
			| Comedy          | Gary Owen             | performer |
			| Theater         | Hamilton              | performer |
			| Cities          | Boston                | city |
			| Venues          | Madison Square Garden | venue |
