@deep-links
@edge
@e2e
@navigation
@web
Feature: Legacy Deep Link and Share Redirects

	@automation
	@smoke
	Scenario: Legacy deep link route preserves native app destination
		Given the legacy dl route targets a valid event
		When the user requests the legacy dl route without following redirects
		Then the response redirects with status 302
		And the redirect location uses the native deep link scheme
		And the redirect location keeps the event path and query

	@automation
	Scenario: Legacy deferred deep link route uses desktop fallback
		Given the legacy ldl route targets a valid listing
		And the request user agent identifies a desktop browser
		When the user requests the legacy ldl route without following redirects
		Then the response redirects with status 302
		And the redirect location is "/"

	@automation
	Scenario: Legacy deferred deep link route produces mobile handoff link
		Given the legacy ldl route targets a valid listing
		And the request user agent identifies a mobile browser
		When the user requests the legacy ldl route without following redirects
		Then the response redirects with status 302
		And the redirect location points to a mobile app handoff link

	@automation
	Scenario: Share code route starts redeem flow
		Given a valid share code exists
		When the user requests the share code route without following redirects
		Then the response redirects with status 302
		And the redirect location points to the profile redeem route
		And the redirect location keeps the share code

	@automation
	Scenario: Ticket redirect route points to shared ticket host
		Given a valid shared ticket ID exists
		When the user requests the ticket redirect route without following redirects
		Then the response redirects with status 302
		And the redirect location points to the shared ticket host
		And the redirect location keeps the ticket ID

	@automation
	Scenario: Original ticket redirect route points to shared ticket host
		Given a valid original shared ticket ID exists
		When the user requests the original ticket redirect route without following redirects
		Then the response redirects with status 302
		And the redirect location points to the shared ticket host
		And the redirect location keeps the ticket ID

	@automation
	Scenario: Invalid share code route returns to discovery
		Given the share code route uses an invalid token
		When the user requests the share code route without following redirects
		Then the response redirects with status 302
		And the redirect location is "/"

	@automation
	Scenario: Unknown web route returns not found
		Given a web route targets an unknown destination
		When the user requests the unknown web route
		Then the response status is 404
		And the not found response shows heading "Not Found" and recovery CTA "the app"

	@automation
	@mobile-web
	Scenario Outline: Mobile browser app link preserves the handoff target
		Given the <link_type> app link targets a valid <target_type>
		When the mobile web user opens the <link_type> app link
		Then the mobile handoff link preserves the <target_type> target

		Examples:
			| link_type | target_type |
			| iOS       | event       |
			| Android   | listing     |
			| Branch    | event       |
