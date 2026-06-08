# cspell:words noindex
@edge
@e2e
@error
@web
Feature: Web unavailable and not found pages

	Background:
		Given the user opens the the app website

	@automation
	@smoke
	Scenario: Unavailable page gives the user recovery choices
		When the user opens the unavailable page
		Then the unavailable page appears within 1000 ms
		And the user sees the unavailable page heading
		And the user sees the unavailable page recovery copy
		And the user sees a link back to Discover events

	@automation
	@navigation
	Scenario: User returns to discovery from the unavailable page
		Given the user opens the unavailable page
		And the user sees a link back to Discover events
		When the user chooses the Discover events link
		Then the home page appears within 1000 ms
		And the user sees the Discover event feed

	@automation
	@smoke
	Scenario: Unknown route gives the user not found recovery choices
		When the user opens an unknown web route
		# Intentional technical coverage: not-found routes must return a real 404 for SEO and crawler behavior.
		Then the response status is 404
		And the not found page appears within 1000 ms
		And the user sees the not found page heading
		And the user sees a link back to Discover events

	@automation
	@navigation
	Scenario: User returns to discovery from the not found page
		Given the user opens an unknown web route
		And the not found page appears within 1000 ms
		When the user chooses the Discover events link
		Then the home page appears within 1000 ms
		And the user sees the Discover event feed

	@automation
	@seo
	Scenario: Not found page carries non-indexable metadata
		When the user opens an unknown web route
		# Intentional SEO coverage for crawler-facing metadata, not user-visible page behavior.
		And the user views the page source
		Then the user sees the robots meta tag
		And the robots meta tag content includes "noindex"
		And the canonical link tag isn't present

	@automation
	@seo
	Scenario: Unavailable page preserves canonical recovery metadata
		When the user opens the unavailable page
		# Intentional SEO coverage for crawler-facing metadata, not user-visible page behavior.
		And the user views the page source
		Then the user sees the title tag
		And the title tag text isn't empty
		And the user sees the robots meta tag

	@automation
	@mobile-web
	@smoke
	Scenario: Mobile web unavailable page keeps recovery actions visible
		When the user opens the mobile web unavailable page
		Then the unavailable page appears within 1000 ms
		And the user sees the unavailable page heading
		And the user sees a link back to Discover events
		And the user sees the mobile web navigation

	@automation
	@mobile-web
	@smoke
	Scenario: Mobile web not found page keeps recovery actions visible
		When the user opens an unknown mobile web route
		# Intentional technical coverage: not-found routes must return a real 404 for SEO and crawler behavior.
		Then the response status is 404
		And the not found page appears within 1000 ms
		And the user sees the not found page heading
		And the user sees a link back to Discover events
		And the user sees the mobile web navigation
