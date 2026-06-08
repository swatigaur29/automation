@search
@navigation
@e2e
@web
Feature: Search Navigation to Team/Artist/Venue Pages

    Background:
        Given the user opens the the app web application

    @automation
    @smoke
    Scenario Outline: User searches for a team and views team page
        Given the user is on the home page
        When the user presses on the search bar
        And the user types "<team_name>" in the search bar
        Then the user sees search suggestions appear within 750 ms
        And the user sees "<team_name>" in the search results within 10000 ms
        # 10000 ms allows for search API response and results DOM update; avoids flakiness on slow networks.
        # In the website, team results appear under the Performers section
        And the user sees "<team_name>" listed under performers
        And the user presses on "<team_name>" in the search results
        And the user is on the "<team_name>" schedule page within 10000 ms

        Examples:
            | team_name          |
            | Dallas Cowboys     |
            | Chicago Bulls      |
            | Colorado Rockies   |
            | New York Rangers |
            | Colorado Rapids |
            | US Open |
            | Washington Wizards  |
            | Washington Capitals |
            | Baltimore Ravens   |

    @automation
    @smoke
    Scenario Outline: User searches for an artist and sees results
        Given the user is on the home page
        When the user presses on the search bar
        And the user types "<artist_name>" in the search bar
        Then the user sees search suggestions appear within 10000 ms
        And the user sees "<artist_name>" in the search results within 10000 ms
        And the user sees "<artist_name>" listed under performers

        Examples:
            | artist_name          |
            | Lady Gaga            |
            | Andrea Bocelli       |
            | My Chemical Romance  |

    @automation
    @smoke
    Scenario Outline: User searches for a venue and views venue page
        Given the user is on the home page
        When the user presses on the search bar
        And the user types "<venue_name>" in the search bar
        Then the user sees search suggestions appear
        And the user sees "<venue_name>" in the search results within 10000 ms
        And the user sees "<venue_name>" listed under venues
        And the user presses on "<venue_name>" in the search results
        And the user is on the "<venue_name>" page within 20000 ms
        And the user sees the page title includes "<expected_title>"
        And the user sees "<venue_name> Events" as the main heading
          Examples:
            | venue_name                | expected_title                |
            | Capital One Arena         | Capital One Arena Tickets & Events     |
            | The Atlantis              | The Atlantis Tickets & Events           |
            | Lincoln Theatre - NC      | Lincoln Theatre - NC Tickets & Events    |
            | Capital One Hall          | Capital One Hall Tickets & Events         |
            | The All England Lawn Tennis & Croquet Club - Court 1| The All England Lawn Tennis & Croquet Club - Court 1 Tickets & Events|

    @automation
    Scenario Outline: User searches for nonexistent performer and sees no results
        Given the user is on the home page
        When the user presses on the search bar
        And the user types "<invalid_name>" in the search bar
        Then the user sees search suggestions appear within 10000 ms
        And the search suggestion section shows no results
        And the user sees a message indicating no results found

        Examples:
            | invalid_name          |
            | NonexistentTeam123    |
            | InvalidTeamName       |
            | ZZZZZZZZZZZ           |

    @automation
    Scenario Outline: User searches for nonexistent venue and sees no results
        Given the user is on the home page
        When the user presses on the search bar
        And the user types "<invalid_name>" in the search bar
        Then the user sees search suggestions appear within 750 ms
        And the search suggestion section shows no results
        And the user sees a message indicating no results found

        Examples:
            | invalid_name          |
            | NonexistentVenue456   |
            | InvalidVenueName      |
            | XXXXXXXXXXXXXX        |

    @manual
    Scenario Outline: User searches with network connection available or unavailable
        Given the user is on the home page with network connection <network_status>
        When the user searches for "<search_term>"
        Then the user sees <expected_result> within <timeout> ms
        Examples:
            | network_status | search_term        | expected_result                    | timeout |
            | unavailable    | Washington Wizards | no search suggestions appear      | 5000    |
            | available      | Washington Wizards | search suggestions appear          | 750     |

    @automation
    Scenario Outline: User searches with special characters in team name
        Given the user is on the home page
        When the user presses on the search bar
        And the user types "<search_term>" in the search bar
        Then the user sees the "No Results" message

        Examples:
            | search_term          |
            | Washington@Wizards   |
            | Team#123             |
            | Test&Test$           |

    @automation
    Scenario: User searches with long team name
        Given the user is on the home page
        When the user presses on the search bar
        And the user types "ThisIsAVeryLongTeamNameThatExceedsNormalLengthLimitsForTestingPurposes12345" in the search bar
        Then the user sees the "No Results" message

    @automation
    Scenario Outline: User searches with special characters in artist name
        Given the user is on the home page
        When the user presses on the search bar
        And the user types "<search_term>" in the search bar
        Then the user sees the "No Results" message

        Examples:
            | search_term          |
            | Artist@Name          |
            | Performer#123        |
            | Band&Band            |

    @automation
    Scenario Outline: User sees both team/artist/venue pages and individual events in search results
        Given the user is on the home page
        When the user presses on the search bar
        And the user types "<search_term>" in the search bar
        Then the user sees search suggestions appear
        And the user sees the <entity_type> page result listed first
        And the user sees at least two event cards below it

        Examples:
            | search_term          | entity_type |
            | Washington Wizards   | Performers        |
            | Lady Gaga            | Performers      |
            | Capital One Arena    | Venues       |

    @automation
    Scenario Outline: User sees icons and categories in team search results
        Given the user is on the home page
        When the user presses on the search bar
        And the user types "<search_term>" in the search bar
        Then the user sees search suggestions appear
        And the user sees team results show a sports icon
        And the user sees the sports icon shows the appropriate sport emoji
        And the user sees event results show the time in 12-hour format with hour and minutes
        And the user sees event results show the venue name as visible text
        And the user sees event results show the location with city and state as visible text

        Examples:
            | search_term          |
            | Washington Wizards   |

    @automation
    Scenario Outline: User sees icons and categories in artist search results
        Given the user is on the home page
        When the user presses on the search bar
        And the user types "<search_term>" in the search bar
        Then the user sees search suggestions appear
        And the user sees artist results show a performer icon
        And the user sees event results show the time in 12-hour format with hour and minutes
        And the user sees event results show the venue name as visible text
        And the user sees event results show the location with city and state as visible text

        Examples:
            | search_term          |
            | Lady Gaga            |

    @automation
    Scenario Outline: User sees icons and categories in venue search results
        Given the user is on the home page
        When the user presses on the search bar
        And the user types "<search_term>" in the search bar
        Then the user sees search suggestions appear
        And the user sees venue results show a venue indicator
        And the user sees event results show the time in 12-hour format with hour and minutes
        And the user sees event results show the venue name as visible text
        And the user sees event results show the location with city and state as visible text

        Examples:
            | search_term          |
            | Capital One Arena    |
