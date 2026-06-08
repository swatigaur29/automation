@web
@automation-pending
@marketing
@affirm
Feature: Web partner Affirm page

  Background:
    Given the user visits "/partners/affirm"

  @automation
  @smoke
  @p2
  Scenario: User sees partner Affirm page content
    Then the user sees the "Affirm" partner page heading within 1000 ms
    And the user sees the "Buy now, pay over time" financing content within 1000 ms
    And the user sees the "Checking your eligibility" guidance within 1000 ms
    And the user sees the "Shop with Affirm" call to action within 1000 ms

  @automation
  @p2
  Scenario: User follows the Affirm partner call to action
    Given the user sees the "Affirm" partner page heading within 1000 ms
    When the user follows the "Shop with Affirm" call to action
    Then the user reaches the event discovery route within 1000 ms
    And the user returns to the Affirm partner page from browser back within 1000 ms

  @automation
  @p2
  Scenario: User follows partner page legal or support content
    Given the user sees the "Affirm" partner page heading within 1000 ms
    When the user opens the Affirm terms link
    Then the user sees the Affirm terms destination within 1000 ms
    And the user returns to the Affirm partner page from browser back within 1000 ms

  @automation
  @p2
  Scenario: User sees unavailable content guidance on the Affirm partner page
    Given the Affirm partner content is unavailable
    When the user visits "/partners/affirm"
    Then the user sees the "This page is unavailable" partner-page guidance within 1000 ms
    And the user sees the "Explore events" link back to event discovery within 1000 ms

  @automation
  @mobile-web
  @p2
  Scenario: Mobile web user sees Affirm partner content without layout overflow
    Given the user uses a mobile web viewport
    When the user visits "/partners/affirm"
    Then the user sees the "Affirm" partner page heading within 1000 ms
    And the user sees financing content stacked in one column within 1000 ms
    And the user sees the "Shop with Affirm" call to action within 1000 ms
    And the page avoids horizontal scrolling within 1000 ms
