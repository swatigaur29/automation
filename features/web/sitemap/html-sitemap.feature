# cspell:words matchups
@e2e
@navigation
@web
Feature: HTML sitemap

	@automation
	@smoke
	Scenario: Sitemap index links to all discoverable sitemap sections
		Given the user opens the HTML sitemap index
		When the sitemap index finishes loading
		Then the user sees the "Sitemap" heading
		And the user sees performer category sections
		And the user sees the "Venues" sitemap section
		And the user sees the "Major Cities and Metropolitan Areas" sitemap section
		And the user sees sitemap links for performers, venues, metros, and matchups

	@automation
	Scenario Outline: Sitemap section page shows a navigable URL list
		Given the user opens the "<section>" HTML sitemap page
		When the sitemap section finishes loading
		Then the user sees the "<heading>" heading
		And the user sees the sitemap URLs navigation
		And each sitemap link opens an internal the app route

		Examples:
			| section    | heading                                   |
			| performers | Performers Sitemap                       |
			| matchups   | Matchups Sitemap                         |
			| venues     | Venues Sitemap                           |
			| metros     | Major Cities and Metropolitan Areas Sitemap |

	@automation
	Scenario Outline: Category sitemap page shows category-specific performer links
		Given the user opens the "<section>" category sitemap for "<category>"
		When the category sitemap finishes loading
		Then the user sees the "<heading>" heading
		And the user sees the sitemap URLs navigation
		And each sitemap link belongs to the selected "<category>" category

		Examples:
			| section    | category | heading          |
			| performers | mlb      | MLB Baseball Sitemap |
			| matchups   | mlb      | MLB Baseball Matchups Sitemap |

	@automation
	Scenario: Sitemap index lets the user navigate to more performer tickets
		Given the user opens the HTML sitemap index
		And the user sees a performer category with a more tickets link
		When the user follows the more tickets link for that performer category
		Then the user sees the matching performer category sitemap page
		And the user sees additional performer links for that category

	@automation
	Scenario: Sitemap index lets the user navigate to more venue tickets
		Given the user opens the HTML sitemap index
		And the user sees venue links in the sitemap index
		When the user follows the "More Venues" sitemap link
		Then the user sees the "Venues Sitemap" sitemap page
		And the user sees venue links in the sitemap URLs navigation

	@automation
	Scenario: Sitemap index lets the user navigate to more city tickets
		Given the user opens the HTML sitemap index
		And the user sees city links in the sitemap index
		When the user follows the "More Cities" sitemap link
		Then the user sees the "Major Cities and Metropolitan Areas Sitemap" sitemap page
		And the user sees city links in the sitemap URLs navigation

	@automation
	Scenario: Empty sitemap index omits unavailable sections
		Given the user opens the HTML sitemap index with no sitemap data
		When the sitemap index finishes loading
		Then the user sees the "Sitemap" heading
		And the user doesn't see unavailable performer, venue, or city sections
		And the user doesn't see empty section lists

	@automation
	Scenario: Sitemap data failure keeps recovery navigation visible
		Given the user opens the HTML sitemap index
		And the user sees no sitemap links
		When the sitemap index finishes loading
		Then the user sees the global header
		And the user sees the global footer
		And the user sees the the app discovery recovery link

	@automation
	Scenario: Unknown sitemap route returns not found
		Given the user opens an unknown HTML sitemap route
		When the page finishes loading
		Then the response status is 404
		And the user sees a "Not Found" heading and "the app" recovery CTA
