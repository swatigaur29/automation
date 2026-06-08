@discovery
@e2e
@web
Feature: Web Metro Selection
	# Timeouts: metro update 10000 ms; Home sections refresh 15000 ms; 500 ms only for navigation-settle assertions.

	Background:
		Given the user is on the home page

	@manual
	@smoke
	Scenario Outline: The metro city is automatically set based on user location
		Given the user's location is <location_type>
		Then the user sees the metro automatically set to "<expected_metro>"
		And the user sees Home screen sections displaying events for "<expected_metro>"

		Examples:
			| location_type   | expected_metro       |
			| San Francisco   | San Francisco        |
			| London          | International Events |

	@automation
	@smoke
	Scenario: The user opens the metro picker
		When the user presses the metro dropdown
		Then the user sees the "metro picker" dropdown within 10000 ms
		And the user sees the following options in the metro picker:
			| Use My Location        |
			| Albuquerque |
			| Atlanta |
			| Austin |
			| Baltimore |
			| Big Sky |
			| Birmingham |
			| Blacksburg |
			| Boise |
			| Boston |
			| Buffalo |
			| Calgary |
			| Charlotte |
			| Chicago |
			| Cincinnati |
			| Cleveland |
			| Columbia |
			| Columbus |
			| Dallas |
			| Denver |
			| Des Moines |
			| Detroit |
			| Edmonton |
			| El Paso |
			| Fayetteville |
			| Fresno |
			| Grand Rapids |
			| Hartford |
			| Honolulu |
			| Houston |
			| Indianapolis |
			| International Events |
			| Jackson/Oxford |
			| Jacksonville/Gainesville |
			| Kansas City |
			| Knoxville |
			| Las Vegas |
			| Lexington |
			| Little Rock |
			| Los Angeles |
			| Louisville |
			| Lubbock |
			| Memphis |
			| Miami |
			| Milwaukee/Green Bay |
			| Minneapolis |
			| Montreal |
			| Morgantown |
			| Nashville |
			| New Orleans |
			| New York City |
			| Oklahoma City/Tulsa |
			| Omaha |
			| Orlando |
			| Ottawa |
			| Philadelphia |
			| Phoenix |
			| Pittsburgh |
			| Portland |
			| Providence |
			| Raleigh/Durham |
			| Reno/Tahoe |
			| Richmond |
			| Sacramento |
			| Salt Lake City |
			| San Antonio |
			| San Diego |
			| Seattle |
			| SF Bay Area |
			| St. Louis |
			| Syracuse |
			| Tallahassee |
			| Tampa |
			| Toronto |
			| Tucson |
			| Vancouver |
			| Washington DC |
			| Winnipeg |

	@automation
	Scenario Outline: The user changes the metro city
		Given the user opens the "metro picker" dropdown
		When the user scrolls to find the "<metro>" city option
		And the user presses the "<metro>" city option
		Then the user sees the metro city updates to "<metro>" within 10000 ms
		And the user no longer sees the "metro picker" dropdown
		And the user sees all Home screen sections refresh for "<metro>" within 15000 ms:
			| Popular Events     |
			| Teams Nearby       |
			| Top Artists        |
			| Events Under $50   |
			| This Weekend       |
		And the user chooses an event from the "<section>" section
		And the user sees the listing page for the selected event

		Examples:
			| metro             | section           |
			| Atlanta           | Popular Events    |
			| Atlanta           | Teams Nearby      |
			| Atlanta           | Top Artists       |
			| Atlanta           | Events Under $50  |
			| Atlanta           | This Weekend      |
			| Austin            | Popular Events    |
			| Austin            | Teams Nearby      |
			| Austin            | Top Artists       |
			| Austin            | Events Under $50  |
			| Austin            | This Weekend      |
			| Use My Location   | Popular Events    |
			| Use My Location   | Teams Nearby      |
			| Use My Location   | Top Artists       |
			| Use My Location   | Events Under $50  |
			| Use My Location   | This Weekend      |

	@automation
	Scenario Outline: The user sees the "metro picker" visible after changing the metro city
		Given the user opens the "metro picker" dropdown
		And the user presses the "<metro>" city option
		Then the user sees the metro city updates to "<metro>" within 10000 ms
		And the user no longer sees the "metro picker" dropdown
		And the user presses the "the app" logo
		And the user sees the "metro picker" dropdown button visible
		And the user sees the metro city "<metro>" remains unchanged

		Examples:
			| metro             |
			| Atlanta           |
			| Austin            |
			| Knoxville         |
			| Nashville         |

	@automation
	@desktop
	Scenario: The user closes the metro picker without changes on the desktop application
		Given the user opens the "metro picker" dropdown
		When the user presses outside the "metro picker" dropdown
		Then the user sees the "metro picker" dropdown closed
		And the user sees the metro remains unchanged

	@automation
	@mobile-web
	Scenario: The user closes the metro picker without changes on the mobile application
		Given the user opens the "metro picker" dropdown
		When the user presses the close button
		Then the user sees the "metro picker" dropdown closed
		And the user sees the metro remains unchanged

	@automation
	@mobile-web
	Scenario: "Use My Location" remains sticky on the mobile application
		Given the user opens the "metro picker" dropdown
		When the user swipes down the page
		Then the user sees the "Use My Location" option remains sticky on the top of the page

	@automation
	# 500 ms: navigation-settle only; metro is already updated after selection.
	Scenario Outline: The metro persists when navigating through the application
		Given the user opens the "metro picker" dropdown
		And the user presses the "<metro>" city option
		And the user sees the metro city updates to "<metro>" within 5000 ms
		When the user chooses an event from the "Popular Events" section
		And the user presses the back button to return to the Home screen within 500 ms
		Then the user sees the metro remains "<metro>"
		And the user sees all Home screen sections display data for "<metro>"

		Examples:
			| metro      |
			| Knoxville  |
			| Nashville  |
			| Austin     |

	@manual
	# 500 ms: quick assertion after refresh; full load not required.
	Scenario Outline: The network fails during metro change
		Given the user opens the "metro picker" dropdown
		And the user disables the network connection
		When the user presses the "<target_metro>" city option
		Then the user doesn't see the "Popular Events" section
		And the user sees the metro as "<target_metro>"
		And the user enables the network connection
		And the user refreshes the page
		And the user sees the metro updates to "<target_metro>" within 500 ms
		And the user sees the "Popular Events" section

		Examples:
			| target_metro |
			| Seattle      |
			| Nashville    |
			| Austin       |
