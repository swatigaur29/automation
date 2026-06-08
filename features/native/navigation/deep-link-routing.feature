# cspell:words BNC myapp
@deep-links
@e2e
@native
@navigation
Feature: Native Deep Link Routing

	@automation
	@smoke
	Scenario Outline: Universal links open release gate native destinations
		Given the user starts from outside the app
		When the user opens universal link "<link>"
		Then the "<destination>" screen appears within 5000 ms

		Examples:
			| link                                                   | destination           |
			| https://www.junipersquare.com/events/san-francisco-giants-ticket | Event Details         |
			| https://www.junipersquare.com/listings/mobile-transfer-ticket     | Listing Details       |
			| https://www.junipersquare.com/performers/san-francisco-giants    | Performer Schedule    |
			| https://www.junipersquare.com/venues/oracle-park                 | Venue Details         |
			| https://www.junipersquare.com/account/my-tickets                 | My Tickets            |
			| https://www.junipersquare.com/sell                               | Sell Tickets          |
			| https://www.junipersquare.com/profile/redeem/GAME5               | Redeem Code           |
			| https://www.junipersquare.com/profile                            | Account               |
			| https://www.junipersquare.com/settings                           | Settings              |

	@automation
	@smoke
	Scenario Outline: Push-format links open release gate native destinations
		Given the user starts from outside the app
		When the user opens app link "<link>"
		Then the "<destination>" screen appears within 5000 ms

		Examples:
			| link                                      | destination        |
			| myapp:///transaction/<order_id>     | Order Confirmation |
			| myapp:///profile/redeem/<code>      | Redeem Code        |
			| myapp:///metros/<metro_slug>        | Discover           |
			| myapp:///performers/<performer_id>  | Performer Schedule |
			| myapp:///venues/<venue_id>          | Venue Details      |
			| myapp:///events/<event_id>          | Event Details      |
			| myapp:///listings/<listing_id>      | Listing Details    |
			| myapp:///listings/<listing_id>/map  | Seat Map           |

	@automation
	@smoke
	Scenario Outline: Branch links preserve campaign destination routing
		Given the user starts from outside the app
		When the user opens BNC link "<source>"
		Then the "<destination>" screen appears within 5000 ms
		And the user sees content for "<context>" within 5000 ms

		Examples:
			| source                | destination        | context          |
			| transaction email CTA | Order Confirmation | purchased event  |
			| transaction SMS       | Order Confirmation | purchased event  |
			| magic link email      | Account            | authenticated user |
			| listing notification  | Listing Details    | promoted listing |
			| resale SMS            | Resale Dashboard   | active listing   |
			| give/get share        | Invite Friends     | share code       |
			| welcome email CTA     | Discover           | selected metro   |
			| invalid-card SMS      | Payment Methods    | saved card       |
			| marketing email CTA   | Event Details      | promoted event   |

	@automation
	Scenario: Magic login link authenticates and opens My Tickets
		Given the user isn't authenticated
		And the user requested a magic login link for My Tickets
		When the user opens the magic login link
		Then the user reaches the authenticated My Tickets screen within 5000 ms
		And the user sees upcoming tickets within 5000 ms

	@automation
	Scenario: Magic login link authenticates and opens Account
		Given the user isn't authenticated
		And the user requested a magic login link for Account
		When the user opens the magic login link
		Then the user reaches the authenticated Account screen within 5000 ms
		And the user sees profile details within 5000 ms

	@automation
	Scenario: Redeem-code link resumes after authentication
		Given the user isn't authenticated
		When the user opens app link "myapp:///profile/redeem/GAME5"
		And the user completes authentication
		Then the Redeem Code screen appears within 5000 ms
		And the code "GAME5" appears within 5000 ms

	@automation
	Scenario: Sell link opens selling after authentication
		Given the user isn't authenticated
		When the user opens universal link "https://www.junipersquare.com/sell"
		And the user completes authentication
		Then the Sell Tickets screen appears within 5000 ms
		And the user sees sellable tickets within 5000 ms

	@automation
	Scenario: Ticket link opens order details after authentication
		Given the user isn't authenticated
		When the user opens app link "myapp:///transaction/<order_id>"
		And the user completes authentication
		Then the Order Confirmation screen appears within 5000 ms
		And the user sees the linked order within 5000 ms

	@automation
	Scenario: Unknown deep link falls back to Discover
		Given the user starts from outside the app
		When the user opens app link "myapp:///unknown/release-gate"
		Then the native deep link returns to the Discover screen within 5000 ms

	@automation
	Scenario: Deferred onboarding resumes the original destination
		Given the app received the Sell Tickets deep link before first launch
		When the user completes onboarding
		Then the Sell Tickets screen appears within 5000 ms

	@manual
	Scenario Outline: User without the app follows native attribution fallback
		# App-install fallback crosses the browser, store, install, and first-launch boundary.
		Given the app isn't installed
		When the user opens native campaign link "<source>"
		Then the app store page appears within 5000 ms
		And first launch preserves the "<destination>" destination

		Examples:
			| source                | destination        |
			| transaction SMS       | Order Confirmation |
			| listing notification  | Listing Details    |
			| give/get share        | Invite Friends     |
			| marketing email CTA   | Event Details      |
