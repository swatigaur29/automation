@search
@e2e
@web
Feature: Header Search Functionality

    Background:
        Given the user opens the the app application

    @automation
    Scenario Outline: Search bar is visible on the page
        When the user is on the <page> page
        Then the search bar labeled "Search team, artist or venue" is visible

        Examples:
            | page                |
            | home_page                               |
            | listing_page                            |
            | listing_detail_page                     |
            | about_company_page                      |
            | company_blog_page                       |
            | company_careers_page                    |
            | company_press_page                      |
            | company_promo_codes_page                |
            | company_support_page                    |
            | company_why_myapp_page               |
            | policies_myapp_guarantee_page        |
            | policies_price_guarantee_page           |
            | policies_share_codes_page               |
            | policies_registered_brokers_page        |
            | performer_category_page                 |
            | performer_schedule_page                 |

    @automation
	Scenario Outline: Default search results are visible
		When the user is on the <page> page
		Then the "Teams Near You" section is visible
		And the "Popular Events Near You" section is visible

        Examples:
			| page                |
            | home_page                               |
			| listing_page                            |
			| listing_detail_page                     |
			| about_company_page                      |
			| company_blog_page                       |
			| company_careers_page                    |
			| company_press_page                      |
			| company_promo_codes_page                |
			| company_support_page                    |
			| company_why_myapp_page               |
			| policies_myapp_guarantee_page        |
			| policies_price_guarantee_page           |
			| policies_share_codes_page               |
			| policies_registered_brokers_page        |
			| performer_category_page                 |
			| performer_schedule_page                 |

    @automation
	Scenario Outline: Default search results for "recently viewed events" are visible
        Given the user viewed at least one event
        When the user is on the <page> page
        Then the "Recently Viewed Events" section is visible
        And the "Recently Viewed Events" section shows the most recent events viewed by the user

        Examples:
			| page                |
            | home_page                               |
			| listing_page                            |
			| listing_detail_page                     |
			| about_company_page                      |
			| company_blog_page                       |
			| company_careers_page                    |
			| company_press_page                      |
			| company_promo_codes_page                |
			| company_support_page                    |
			| company_why_myapp_page               |
			| policies_myapp_guarantee_page        |
			| policies_price_guarantee_page           |
			| policies_share_codes_page               |
			| policies_registered_brokers_page        |
			| performer_category_page                 |
			| performer_schedule_page                 |

	@automation
	Scenario Outline: Search for valid results in search bar
        Given the user is on the <page> page
		When the user presses on the search bar
		And the user enters "<search_query>" in the search bar
		Then search suggestions related to "<search_query>" are visible within 1000 ms
		And the user chooses "<expected_result>" from the search results
		And the event details page for "<expected_result>" is visible

		Examples:
			| page                | search_query    | expected_result   |
			| home_page           | Canucks         | Canucks @ Kings   |
			| listing_page        | Charlie Wilson  | Charlie Wilson    |
			| listing_detail_page | Coca-Cola Roxy  | Coca-Cola Roxy    |
			| about_company_page  | Canucks         | Canucks @ Kings   |
			| company_blog_page   | Charlie Wilson  | Charlie Wilson    |
			| company_careers_page | Coca-Cola Roxy  | Coca-Cola Roxy    |
			| company_press_page  | Canucks         | Canucks @ Kings   |
			| company_promo_codes_page | Charlie Wilson  | Charlie Wilson    |
			| company_support_page  | Coca-Cola Roxy  | Coca-Cola Roxy    |
			| company_why_myapp_page | Canucks         | Canucks @ Kings   |
			| policies_myapp_guarantee_page | Charlie Wilson  | Charlie Wilson    |
			| policies_price_guarantee_page | Coca-Cola Roxy  | Coca-Cola Roxy    |
			| policies_share_codes_page | Canucks         | Canucks @ Kings   |
			| policies_registered_brokers_page | Charlie Wilson  | Charlie Wilson    |
			| performer_category_page | Coca-Cola Roxy  | Coca-Cola Roxy    |
			| performer_schedule_page | Canucks         | Canucks @ Kings   |

    @automation
	Scenario Outline: Search for an invalid or non-existent term (zero-results flow)
        Given the user is on the <page> page
		When the user presses on the search bar
		And the user enters "abcdefg" in the search bar
		Then the search suggestion section shows no results

		Examples:
			| page                |
            | home_page                               |
			| listing_page                            |
			| listing_detail_page                     |
			| about_company_page                      |
			| company_blog_page                       |
			| company_careers_page                    |
			| company_press_page                      |
			| company_promo_codes_page                |
			| company_support_page                    |
			| company_why_myapp_page               |
			| policies_myapp_guarantee_page        |
			| policies_price_guarantee_page           |
			| policies_share_codes_page               |
			| policies_registered_brokers_page        |
			| performer_category_page                 |
			| performer_schedule_page                 |

	@automation
	Scenario Outline: Clear the search bar and show default suggestions
        Given the user is on the <page> page
        And the user entered the search query "concert"
        And the user sees search suggestions that contain the text "concert"
		When the user clears the search bar
		Then the "Teams Near You" section is visible
		And the "Popular Events Near You" section is visible

        Examples:
			| page                |
            | home_page                               |
			| listing_page                            |
			| listing_detail_page                     |
			| about_company_page                      |
			| company_blog_page                       |
			| company_careers_page                    |
			| company_press_page                      |
			| company_promo_codes_page                |
			| company_support_page                    |
			| company_why_myapp_page               |
			| policies_myapp_guarantee_page        |
			| policies_price_guarantee_page           |
			| policies_share_codes_page               |
			| policies_registered_brokers_page        |
			| performer_category_page                 |
			| performer_schedule_page                 |

	@automation
    Scenario Outline: Cancel search operation
        Given the user is on the <page> page
        And the user entered the search query "concert"
        And the user sees the search suggestions for "concert"
        When the user presses the "Close" button
        Then the user returns to the <page> page
        And the search bar is empty

        Examples:
			| page                |
            | home_page                               |
			| listing_page                            |
			| listing_detail_page                     |
			| about_company_page                      |
			| company_blog_page                       |
			| company_careers_page                    |
			| company_press_page                      |
			| company_promo_codes_page                |
			| company_support_page                    |
			| company_why_myapp_page               |
			| policies_myapp_guarantee_page        |
			| policies_price_guarantee_page           |
			| policies_share_codes_page               |
			| policies_registered_brokers_page        |
			| performer_category_page                 |
			| performer_schedule_page                 |

	@manual
	Scenario Outline: Handle network failure during search
        Given the user is on the <page> page
        And the network connection becomes unavailable
		When the user presses on the search bar
		And the user enters "Canucks" in the search bar
		Then the search suggestion section shows no results

		Examples:
			| page                |
            | home_page                               |
			| listing_page                            |
			| listing_detail_page                     |
			| about_company_page                      |
			| company_blog_page                       |
			| company_careers_page                    |
			| company_press_page                      |
			| company_promo_codes_page                |
			| company_support_page                    |
			| company_why_myapp_page               |
			| policies_myapp_guarantee_page        |
			| policies_price_guarantee_page           |
			| policies_share_codes_page               |
			| policies_registered_brokers_page        |
			| performer_category_page                 |
			| performer_schedule_page                 |

    @manual
	Scenario Outline: Retry search operation after network restoration
        Given the user is on the <page> page
        And the network connection becomes unavailable
		When the network connection becomes available
		And the user enters "Canucks" in the search bar
		Then the search suggestion section shows results related to "Canucks"

		Examples:
			| page                |
            | home_page                               |
			| listing_page                            |
			| listing_detail_page                     |
			| about_company_page                      |
			| company_blog_page                       |
			| company_careers_page                    |
			| company_press_page                      |
			| company_promo_codes_page                |
			| company_support_page                    |
			| company_why_myapp_page               |
			| policies_myapp_guarantee_page        |
			| policies_price_guarantee_page           |
			| policies_share_codes_page               |
			| policies_registered_brokers_page        |
			| performer_category_page                 |
			| performer_schedule_page                 |

	@manual
	Scenario Outline: Update real-time search results as user types
        Given the user is on the <page> page
		When the user presses on the search bar
		And the user enters "C" in the search bar
		Then search suggestions related to "C" are visible within 1000 ms
		And the user continues typing "a" in the search bar
		And the search suggestions update to show results related to "Ca" within 1000 ms
		And the user continues typing "nucks" in the search bar
        And the search suggestions update to show results related to "Canucks" within 1000 ms

        Examples:
			| page                |
            | home_page                               |
			| listing_page                            |
			| listing_detail_page                     |
			| about_company_page                      |
			| company_blog_page                       |
			| company_careers_page                    |
			| company_press_page                      |
			| company_promo_codes_page                |
			| company_support_page                    |
			| company_why_myapp_page               |
			| policies_myapp_guarantee_page        |
			| policies_price_guarantee_page           |
			| policies_share_codes_page               |
			| policies_registered_brokers_page        |
			| performer_category_page                 |
			| performer_schedule_page                 |

	@automation
	Scenario Outline: Show search results in correct sections based on search type
        Given the user is on the <page> page
		When the user presses on the search bar
		And the user enters "<search_query>" in the search bar
		Then search suggestions related to "<search_query>" are visible within 1000 ms
		And "<search_query>" appears under the "<expected_section>" section
		And related events for "<search_query>" are visible in the events section

        Examples:
        | page                | search_query    | expected_section |
            | home_page                               |Taylor Swift|Performer|
			| listing_page                            |Taylor Swift|Performer|
			| listing_detail_page                     |Taylor Swift|Performer|
			| about_company_page                      |Taylor Swift|Performer|
			| company_blog_page                       |Taylor Swift|Performer|
			| company_careers_page                    |Taylor Swift|Performer|
			| company_press_page                      |Taylor Swift|Performer|
			| company_promo_codes_page                |Taylor Swift|Performer|
			| company_support_page                    |Taylor Swift|Performer|
			| company_why_myapp_page               |Taylor Swift|Performer|
			| policies_myapp_guarantee_page        |Taylor Swift|Performer|
			| policies_price_guarantee_page           |Taylor Swift|Performer|
			| policies_share_codes_page               |Taylor Swift|Performer|
			| policies_registered_brokers_page        |Taylor Swift|Performer|
			| performer_category_page                 |Taylor Swift|Performer|
			| performer_schedule_page                 |Taylor Swift|Performer|
            | home_page                               |Canucks|Team|
			| listing_page                            |Canucks|Team|
			| listing_detail_page                     |Canucks|Team|
			| about_company_page                      |Canucks|Team|
			| company_blog_page                       |Canucks|Team|
			| company_careers_page                    |Canucks|Team|
			| company_press_page                      |Canucks|Team|
			| company_promo_codes_page                |Canucks|Team|
			| company_support_page                    |Canucks|Team|
			| company_why_myapp_page               |Canucks|Team|
			| policies_myapp_guarantee_page        |Canucks|Team|
			| policies_price_guarantee_page           |Canucks|Team|
			| policies_share_codes_page               |Canucks|Team|
			| policies_registered_brokers_page        |Canucks|Team|
			| performer_category_page                 |Canucks|Team|
			| performer_schedule_page                 |Canucks|Team|
            | home_page                               |Coca-Cola Roxy|Venue|
			| listing_page                            |Coca-Cola Roxy|Venue|
			| listing_detail_page                     |Coca-Cola Roxy|Venue|
			| about_company_page                      |Coca-Cola Roxy|Venue|
			| company_blog_page                       |Coca-Cola Roxy|Venue|
			| company_careers_page                    |Coca-Cola Roxy|Venue|
			| company_press_page                      |Coca-Cola Roxy|Venue|
			| company_promo_codes_page                |Coca-Cola Roxy|Venue|
			| company_support_page                    |Coca-Cola Roxy|Venue|
			| company_why_myapp_page               |Coca-Cola Roxy|Venue|
			| policies_myapp_guarantee_page        |Coca-Cola Roxy|Venue|
			| policies_price_guarantee_page           |Coca-Cola Roxy|Venue|
			| policies_share_codes_page               |Coca-Cola Roxy|Venue|
			| policies_registered_brokers_page        |Coca-Cola Roxy|Venue|
			| performer_category_page                 |Coca-Cola Roxy|Venue|
			| performer_schedule_page                 |Coca-Cola Roxy|Venue|

	@automation
	Scenario Outline: Show "Teams Near You" section functionality
        Given the user is on the <page> page
        And the user chooses the "Atlanta" metro city
		And the user presses on the search bar
		Then the "Teams Near You" section lists teams relevant to "Atlanta" location
		And each team appears as a tag
		And the user presses on a team tag
		And search results related to that team are visible within 1000 ms

        Examples:
			| page                |
            | home_page                               |
			| listing_page                            |
			| listing_detail_page                     |
			| about_company_page                      |
			| company_blog_page                       |
			| company_careers_page                    |
			| company_press_page                      |
			| company_promo_codes_page                |
			| company_support_page                    |
			| company_why_myapp_page               |
			| policies_myapp_guarantee_page        |
			| policies_price_guarantee_page           |
			| policies_share_codes_page               |
			| policies_registered_brokers_page        |
			| performer_category_page                 |
			| performer_schedule_page                 |

	@automation
	Scenario Outline: Show "Popular Events Near You" section
        Given the user is on the <page> page
        And the user chooses the "Atlanta" metro city
		Then the "Popular Events Near You" section lists trending local events for the chosen metro city
		And each card shows event name
		And each card shows date
		And each card shows time
		And each card shows location
		And each card shows price
		And the user presses on an event card
		And the event details page opens

        Examples:
			| page                |
            | home_page                               |
			| listing_page                            |
			| listing_detail_page                     |
			| about_company_page                      |
			| company_blog_page                       |
			| company_careers_page                    |
			| company_press_page                      |
			| company_promo_codes_page                |
			| company_support_page                    |
			| company_why_myapp_page               |
			| policies_myapp_guarantee_page        |
			| policies_price_guarantee_page           |
			| policies_share_codes_page               |
			| policies_registered_brokers_page        |
			| performer_category_page                 |
			| performer_schedule_page                 |