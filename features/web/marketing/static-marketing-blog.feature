@web
@marketing
Feature: Static marketing and blog pages

  @automation
  @smoke
  @p2
  Scenario: User sees company page content
    Given the user visits "/about"
    Then the user sees the "About the app" page heading
    And the user sees the "Our mission" section content
    And the user sees the "Download the app" link with a valid destination

  @automation
  @p2
  Scenario: User sees Why the app content
    Given the user visits "/why-myapp"
    Then the user sees the "Why the app" page heading
    And the user sees the "Best prices" value proposition
    And the user sees the "Get the app" call to action

  @automation
  @p2
  Scenario: User sees careers page content
    Given the user visits "/careers"
    Then the user sees the "Careers" page heading
    And the user sees the "Open positions" section
    And the user sees the "View open roles" link with a valid destination

  @automation
  @p2
  Scenario: User opens the blog index
    Given the user visits "/blog"
    Then the user sees the "the app Blog" page heading
    And the user sees at least one blog post card
    And each visible blog post card includes:
      | Title |
      | Link  |

  @automation
  @p2
  Scenario: User opens a blog post
    Given the user visits "/blog"
    When the user opens the first visible blog post card
    Then the user sees the blog post detail heading
    And the user sees the blog post article body
    And the current URL path starts with "/blog/"
    And the user sees the "Blog" link back to the blog index

  @automation
  @p2
  Scenario: User sees CMS path-group static page content
    Given the user visits "/guarantee"
    Then the user sees the "the app Guarantee" page heading
    And the user sees the "All-in pricing" section content
    And the user sees the "Get the app" link with a valid destination

  @automation-pending
  @p2
  # Pending: deterministic unavailable-content coverage requires a CMS/static-content API mock target; offline mode would test network failure, not missing static content.
  Scenario: User sees unavailable static content guidance
    Given static page content for "/guarantee" is unavailable
    When the user visits "/guarantee"
    Then the user sees the "This page is unavailable" guidance message
    And the user sees the "Explore events" link back to event discovery

  @automation
  @mobile-web
  @p2
  Scenario: Mobile web user sees static marketing content without layout overflow
    Given the user uses a mobile web viewport
    When the user visits "/about"
    Then the user sees the "About the app" page heading
    And the user sees static content stacked in one column
    And the user sees the primary call to action
    And the page avoids horizontal scrolling
