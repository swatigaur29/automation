# cspell:words robots lasvegas losangeles newyork seattle mlbsfg jenniferlopez musicjenniferlopez musictaylorswift musicbadbunny mlblad jsonld Breadcrumb List chicago miami atlanta austin denver phoenix dallas houston boston nashville noindex noarchive broadway jennifertickets lastmod sitemap sitemapindex dodgers wrigley fenway madison knicks sheeran
@seo
@e2e
@web
Feature: Web search engine optimization validation

	Background:
		Given the user opens the the app website

	@automation
	Scenario Outline: Indexable pages expose core search engine optimization markup
		When the user navigates using search engine optimization profile "<nav>" "<path>" "<section>"
		And the user views the page source
		Then the user sees the canonical link tag
		And the canonical link href meets expectation "<canonical>"
		And the user sees the robots meta tag
		And the robots meta tag doesn't contain "noindex"
		And the user sees the title tag
		And the title tag includes text content
		And the primary page heading meets search engine optimization profile "<h1_profile>"
		And the main body content on the page includes paragraph tags
		And structured breadcrumb markup meets "<breadcrumb>"

		# nav values: "visit" navigates directly to the path; "visit_stable" targets performer
		# pages with stable paths that don't expire on a specific event date;
		# "event" navigates via the home carousel to an event page; "home" loads the homepage.
		# breadcrumb column: "require" asserts breadcrumb markup is present; "skip" bypasses the
		# check for page types that intentionally omit breadcrumbs (for example, standalone landing pages).
		# Kept as a column to accommodate such page types when added in future.
		Examples:
			| nav          | path                                                  | section          | canonical | h1_profile  | breadcrumb |
			| visit        | /cities/lasvegas                                      | -                | city      | hero        | require    |
			| visit        | /cities/losangeles                                    | -                | city      | hero        | require    |
			| visit        | /cities/newyork                                       | -                | city      | hero        | require    |
			| visit        | /cities/seattle                                       | -                | city      | hero        | require    |
			| visit        | /cities/chicago                                       | -                | city      | hero        | require    |
			| visit        | /cities/miami                                         | -                | city      | hero        | require    |
			| visit        | /cities/atlanta                                       | -                | city      | hero        | require    |
			| visit        | /cities/austin                                        | -                | city      | hero        | require    |
			| visit        | /cities/denver                                        | -                | city      | hero        | require    |
			| visit        | /cities/phoenix                                       | -                | city      | hero        | require    |
			| visit        | /cities/dallas                                        | -                | city      | hero        | require    |
			| visit        | /cities/houston                                       | -                | city      | hero        | require    |
			| visit        | /cities/boston                                        | -                | city      | hero        | require    |
			| visit        | /cities/nashville                                     | -                | city      | hero        | require    |
			| home         | -                                                     | -                | home      | home_search | require    |
			| visit        | /sphere-tickets/venues/sphere_lv                    | -                | self      | hero        | require    |
			| visit        | /atlanta-hawks-tickets/venues/state_farm_arena      | -                | self      | hero        | require    |
			| visit        | /los-angeles-dodgers-tickets/venues/dodger_stadium    | -                | self      | hero        | require    |
			| visit        | /new-york-knicks-tickets/venues/madison_square_garden | -                | self      | hero        | require    |
			| visit        | /chicago-cubs-tickets/venues/wrigley_field          | -                | self      | hero        | require    |
			| visit        | /boston-red-sox-tickets/venues/fenway_park           | -                | self      | hero        | require    |
			| visit_stable | /san-francisco-giants-tickets/performers/mlbsfg       | -                | performer | hero        | require    |
			| visit_stable | /jennifer-lopez-tickets/performers/musicjenniferlopez | -                | performer | hero        | require    |
			| visit_stable | /taylor-swift-tickets/performers/musictaylorswift     | -                | performer | hero        | require    |
			| visit_stable | /bad-bunny-tickets/performers/musicbadbunny           | -                | performer | hero        | require    |
			| visit_stable | /los-angeles-dodgers-tickets/performers/mlblad        | -                | performer | hero        | require    |
			| event        | -                                                     | Popular Events   | event     | hero        | require    |
			| event        | -                                                     | Teams Nearby     | event     | hero        | require    |
			| event        | -                                                     | Top Artists      | event     | hero        | require    |
			| event        | -                                                     | Events Under $50 | event     | hero        | require    |
			| event        | -                                                     | This Weekend     | event     | hero        | require    |
			| event        | -                                                     | Can't Miss       | event     | hero        | require    |

	@automation
	Scenario Outline: Performer pages include only one top-level h1
		When the user navigates using search engine optimization profile "visit_stable" "<path>" "-"
		And the user views the page source
		Then the user sees exactly one h1 tag element

		Examples:
			| path                                                  |
			| /san-francisco-giants-tickets/performers/mlbsfg       |
			| /jennifer-lopez-tickets/performers/musicjenniferlopez |
			| /taylor-swift-tickets/performers/musictaylorswift     |
			| /bad-bunny-tickets/performers/musicbadbunny           |
			| /los-angeles-dodgers-tickets/performers/mlblad        |

	# robots.txt scenarios request /robots.txt from DOMAIN in the test environment.
	@automation
	@smoke
	Scenario: Robots.txt location correct
		When the user requests the address "/robots.txt"
		Then the response status is 200

	@automation
	@smoke
	Scenario Outline: Robots.txt star rule applies to paths
		Given the test retrieves robots.txt
		When the robots star wildcard applies to "<path>"
		Then the access is "<access>"

		Examples:
			| path                                                   | access     |
			| /bad-bunny-tickets/listings/musicbadbunny              | disallowed |
			| /los-angeles-dodgers-tickets/listings/mlblad           | disallowed |
			| /taylor-swift-tickets/listings/musictaylorswift        | disallowed |
			| /                                                      | allowed    |
			| /cities/lasvegas                                       | allowed    |

	@automation
	@smoke
	Scenario: Robots.txt includes the production sitemap line
		Given the test retrieves robots.txt
		Then the robots.txt body includes "Sitemap: https://www.junipersquare.com/sitemap/index.xml"

	# These examples mirror the indexable-pages outline to verify the X-Robots-Tag check
	# at the HTTP header level, distinct from the meta robots tag assertion in the DOM.
	# Don't deduplicate these rows.
	@automation
	Scenario Outline: Indexable HTML documents have no X-Robots-Tag header
		When the user navigates using search engine optimization profile "<nav>" "<path>" "<section>"
		Then the X-robots header isn't present in the server response

		Examples:
			| nav          | path                                                  | section          |
			| visit        | /cities/lasvegas                                      | -                |
			| visit        | /cities/losangeles                                    | -                |
			| visit        | /cities/newyork                                       | -                |
			| visit        | /cities/seattle                                       | -                |
			| visit        | /cities/chicago                                       | -                |
			| visit        | /cities/miami                                         | -                |
			| visit        | /cities/atlanta                                       | -                |
			| visit        | /cities/austin                                        | -                |
			| visit        | /cities/denver                                        | -                |
			| visit        | /cities/phoenix                                       | -                |
			| visit        | /cities/dallas                                        | -                |
			| visit        | /cities/houston                                       | -                |
			| visit        | /cities/boston                                        | -                |
			| visit        | /cities/nashville                                     | -                |
			| home         | -                                                     | -                |
			| visit        | /sphere-tickets/venues/sphere_lv                    | -                |
			| visit        | /atlanta-hawks-tickets/venues/state_farm_arena      | -                |
			| visit        | /los-angeles-dodgers-tickets/venues/dodger_stadium    | -                |
			| visit        | /new-york-knicks-tickets/venues/madison_square_garden | -                |
			| visit        | /chicago-cubs-tickets/venues/wrigley_field          | -                |
			| visit        | /boston-red-sox-tickets/venues/fenway_park           | -                |
			| visit_stable | /san-francisco-giants-tickets/performers/mlbsfg       | -                |
			| visit_stable | /jennifer-lopez-tickets/performers/musicjenniferlopez | -                |
			| visit_stable | /taylor-swift-tickets/performers/musictaylorswift     | -                |
			| visit_stable | /bad-bunny-tickets/performers/musicbadbunny           | -                |
			| visit_stable | /los-angeles-dodgers-tickets/performers/mlblad        | -                |
			| event        | -                                                     | Popular Events   |
			| event        | -                                                     | Teams Nearby     |
			| event        | -                                                     | Top Artists      |
			| event        | -                                                     | Events Under $50 |
			| event        | -                                                     | This Weekend     |
			| event        | -                                                     | Can't Miss       |

	@automation
	Scenario Outline: Search results aren't indexable
		When the user visits the search results page with query "<search_query>"
		And the user views the page source
		Then the user sees the robots meta tag
		And the robots meta tag content includes "noindex, nofollow, noarchive"

		Examples:
			| search_query    |
			| nine inch nails |
			| taylor swift    |
			| lakers tickets  |
			| broadway shows  |
			| comedy tickets  |
			| ed sheeran      |

	@automation
	Scenario Outline: Search results don't have a canonical tag present in HTML
		When the user visits the search results page with query "<search_query>"
		And the user views the page source
		Then the canonical link tag isn't present

		Examples:
			| search_query    |
			| nine inch nails |
			| taylor swift    |
			| lakers tickets  |
			| broadway shows  |
			| comedy tickets  |
			| ed sheeran      |

	@automation
	@smoke
	Scenario: Homepage path responds with 200
		When the user requests the address "/"
		Then the response status is 200

	@automation
	Scenario: Malformed keywords redirect correctly
		When the user requests the address "/jennifertickets/performers/musicjenniferlopez" without following redirects
		Then the response redirects with status 301
		And the redirect location is "/jennifer-lopez-tickets/performers/musicjenniferlopez"

	@automation
	Scenario: Non-secure links redirect to secure protocol
		Given the request uses non-secure protocol
		When the user requests the address "/san-francisco-giants-tickets/performers/mlbsfg" without following redirects
		Then the response redirects with status 301
		And the redirect location uses secure protocol

	@automation
	@smoke
	Scenario Outline: Sitemap endpoints return 200
		When the user requests the address "<path>"
		Then the response status is 200

		Examples:
			| path                              |
			| /html-sitemap                     |
			| /sitemap/index.xml                |
			| /sitemap/comedy-performers.xml    |
			| /sitemap/concert-performers.xml   |
			| /sitemap/sport-performers.xml     |
			| /sitemap/parking-performers.xml   |
			| /sitemap/theater-performers.xml   |

	@automation
	@smoke
	Scenario: XML sitemap index document shape
		When the user requests the address "/sitemap/index.xml"
		Then the response status is 200
		And the response body includes "<?xml"
		And the response body includes "<sitemapindex"
