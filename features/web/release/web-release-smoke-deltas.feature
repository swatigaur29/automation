# cspell:words nomnibar
@e2e
@regression
@web
Feature: Web release smoke deltas
	Release smoke deltas cover checklist items that aren't already represented by
	the core checkout, order confirmation, SEO, metro, search, or event features.

	Background:
		Given the user starts from the release smoke home page

	@automation
	@event
	@smoke
	Scenario: Nomnibar ticket quantity change applies to the selected listing
		Given the user chooses an event from the "Popular Events" section
		And the user sees the event page for the selected event
		When the user opens the ticket quantity menu from the nomnibar
		And the user chooses a different ticket quantity
		And the user chooses a listing from the event page
		Then the listing page shows the chosen ticket quantity
		And the ticket summary shows the same quantity before checkout

	@automation
	@event
	@smoke
	Scenario: Nomnibar event switch opens the chosen event
		Given the user chooses an event from the "Popular Events" section
		And the user sees the event page for the selected event
		When the user opens the event menu from the nomnibar
		And the user chooses a different event from the menu
		Then the event page shows the chosen event name
		And the venue, date, and time match the chosen event
		And listings refresh for the chosen event

	@automation
	@event
	@mobile-web
	Scenario: Mobile web nomnibar menus close from close control and page press
		Given the user chooses an event from the "Popular Events" section
		And the user views the event page on mobile web
		When the user opens each nomnibar menu
		And the user presses close in the menu
		And the user opens each nomnibar menu again
		And the user presses outside the menu
		Then the menu closes

	@automation
	@event
	@desktop
	Scenario: Desktop nomnibar menu content matches event context
		Given the user chooses an event from the "Popular Events" section
		And the user sees the event page for the selected event
		When the user opens each nomnibar menu
		Then the menu shows the selected event name
		And the menu shows the selected date and time
		And the menu shows the selected ticket quantity

	@automation
	@search
	@smoke
	Scenario: Header search top result event opens from the release smoke path
		Given the user opens the release smoke search bar
		When the user enters "Canucks" in the search bar
		And the user chooses the top event result
		Then the event page for the top event result appears
		And the event page shows listings for that event

	@automation
	@account
	@reuse-state
	@smoke
	Scenario: Logged in header exposes My Tickets from release smoke path
		Given the user logs in as an existing user
		When the user opens the account menu from the header
		Then the user sees the "My Tickets" menu option
		And the user chooses "My Tickets" from the account menu
		And the release smoke My Tickets page appears within 5000 ms

	@automation
	@auth
	@smoke
	Scenario: Logged out header opens Log In from release smoke path
		Given the user logs out
		When the user presses the "Log In" header action
		Then the user sees the "Log In" modal within 1000 ms
		And the user sees the email entry state

	@manual
	@auth
	@checkout
	# Requires deterministic SMS delivery and checkout return-link capture.
	Scenario: SMS login returns the user to checkout
		Given the user starts checkout while logged out
		And the user sees the checkout login prompt
		When the user completes SMS login from checkout
		Then the checkout page appears for the same listing
		And the checkout page shows the logged in account state
		And the order summary still matches the selected listing

	@manual
	@auth
	@checkout
	@magiclink
	# Requires deterministic magic link delivery and checkout return-link capture.
	Scenario: Magic link login returns the user to checkout
		Given the user starts checkout while logged out
		And the user sees the checkout login prompt
		When the user completes magic link login from checkout
		Then the checkout page appears for the same listing
		And the checkout page shows the logged in account state
		And the order summary still matches the selected listing

	@manual
	@marketing
	@mobile-web
	# Requires live production install handoff state.
	Scenario: Home page app download handoff opens install destination on mobile web
		Given the user views the home page on mobile web without the app installed
		When the user presses the download app action
		Then the app install destination appears
		And the destination matches the device platform

	@manual
	@marketing
	@mobile-web
	# Requires current mobile-web marketing survey allocation.
	Scenario: Mobile web marketing survey modal doesn't block purchase entry
		Given the user views the home page on mobile web
		And the marketing survey modal appears
		When the user dismisses the survey modal
		Then the user remains on the home page
		And the user chooses an event from the "Popular Events" section
		And the listing page appears

	@manual
	@marketing
	# Requires active release experiment assignment.
	Scenario Outline: Current release experiment variant preserves release smoke path
		Given the user receives the "<variant>" release experiment variant
		When the user opens the release smoke purchase path
		Then the user sees the expected release variant treatment
		And the user reaches checkout from the variant experience

		Examples:
			| variant |
			| control |
			| test    |

	@automation
	@seat-map
	@smoke
	Scenario: Mobile web listing summary shows small map icon and accurate dot
		Given the user chooses an event from the "Popular Events" section
		And the user views listings on mobile web
		When the user chooses a listing from the event page
		Then the listing summary shows the small seat map icon
		And the seat map dot matches the listing section and row

	@automation
	@seat-map
	@smoke
	Scenario: Desktop listing summary shows big map pin and zoom controls
		Given the user chooses an event from the "Popular Events" section
		And the user views listings on desktop web
		When the user chooses a listing from the event page
		Then the listing summary shows the large seat map
		And the selected map pin matches the listing section and row
		And zoom controls change the map scale

	@automation
	@seat-map
	@smoke
	Scenario: Seat map pin price matches listing price before continuing
		Given the user chooses an event from the "Popular Events" section
		And the user is viewing the seating map
		When the user chooses a seat pin showing a price
		Then the listing page shows the same price as the selected map pin
		And the user reaches checkout from that listing
		And checkout shows the same base ticket price

	@manual
	@seat-map
	# Requires map viewport fixture with controlled inventory density.
	Scenario: Update as I move the map refreshes listings for the visible map area
		Given the user switches to map view on an event with dense inventory
		And the user enables "Update as I move the map"
		When the user pans the map to a different section
		Then listing cards refresh for the visible map area
		And visible listing cards match visible map pins

	@manual
	@seat-map
	# Requires deterministic map fixture with disappearing and appearing pins.
	Scenario: Map zoom in adds detailed listing pins
		Given the user switches to map view on an event with dense inventory
		When the user zooms into a seating section
		Then detailed listing pins appear in the zoomed area
		And aggregated pins disappear from the zoomed area

	@manual
	@seat-map
	# Requires deterministic map fixture with disappearing and appearing pins.
	Scenario: Map zoom out restores aggregated listing pins
		Given the user switches to map view on an event with dense inventory
		And the user zooms into a seating section
		When the user zooms out
		Then detailed listing pins disappear from the zoomed area
		And aggregated pins appear again

	@automation
	@discount
	@listing
	Scenario Outline: Listing cards show expected deal tags
		Given the user views listings for an event with "<tag>" inventory
		When the event listing page finishes loading
		Then at least one listing card shows the "<tag>" tag
		And the tagged listing still shows price, section, and row

		Examples:
			| tag          |
			| Great Deal   |
			| Amazing Deal |
			| Super Deal   |
			| Markdown     |
			| Discount     |
			| Primary      |

	@automation
	@listing
	@ticket
	Scenario Outline: Listing cards expose release smoke disclosure tags
		Given the user views listings for an event with "<disclosure>" inventory
		When the event listing page finishes loading
		Then at least one listing card shows the "<disclosure>" disclosure
		And the disclosure remains visible after opening the listing

		Examples:
			| disclosure            |
			| Limited View          |
			| Obstructed View       |
			| Aisle Seat            |
			| Parking PASS Included |

	@automation
	@checkout
	@ticket
	Scenario Outline: Checkout shows release smoke delivery type copy
		Given the user chooses a "<delivery_type>" listing from the event page
		When the user starts checkout for the listing
		Then checkout shows the "<delivery_type>" delivery copy
		And checkout keeps the selected event, section, row, and quantity

		Examples:
			| delivery_type         |
			| Ticketmaster Transfer |
			| Physical Delivery     |
			| Print Only            |

	@manual
	@checkout
	@transfer
	# Requires a fixture where transfer information is incomplete.
	Scenario: Transfer information collection appears before checkout completion
		Given the user starts checkout for a transfer listing requiring recipient details
		When the user reaches the transfer information step
		Then the transfer information form appears
		And the transfer information help pop-up explains why checkout collects the details
		And checkout blocks completion until the user saves the required details

	@automation
	@discount
	@event
	Scenario Outline: Web exclusive and deal sections keep release smoke ordering
		Given the user views an event with "<deal_type>" inventory
		When the event listing page finishes loading
		Then the "<deal_type>" section appears above standard listings
		And the section includes at least one listing card
		And the listing card opens the listing page

		Examples:
			| deal_type          |
			| Web Exclusives Top |
			| Zone Deals         |
			| Cheapest Deal      |

	@manual
	@discount
	@seat-map
	# Requires a fixture with exclusive and super-deal map inventory.
	Scenario: Exclusive and super-deal pins preserve map ordering
		Given the user switches to map view for an event with exclusive inventory
		When the user views the visible map pins
		Then exclusive pins appear before standard pins in the listing order
		And the super-deal pin uses the highlighted deal treatment
		And choosing either pin opens the matching listing
