@web
@marketing
@recommendations
Feature: Web Picks page

  Background:
    Given the user visits "/picks"

  @automation
  @smoke
  @p2
  Scenario: User sees Picks page content
    Then the user sees Picks page heading
    And the user sees Picks hero content
    And the user sees recommended pick cards
    And the user sees reviews content
    And the user sees FAQ content

  @automation
  @p2
  Scenario: User opens a Picks card
    Given the user sees recommended pick cards
    When the user opens a pick card
    Then the user reaches the pick card destination
    And the user sees event or performer context

  @automation
  @p2
  Scenario: User uses the Picks sign-up call to action
    Given the user sees Picks page content
    When the user follows the sign-up call to action
    Then the user reaches the sign-up destination
    And the user returns to the Picks page from browser back

  @automation
  @p2
  Scenario: User reads Picks FAQ content
    Given the user sees FAQ content
    When the user opens an FAQ item
    Then the user sees FAQ answer content
    And the user remains on the Picks page route

  @automation
  @p2
  Scenario: User sees unavailable content guidance on Picks
    Given Picks content is unavailable
    When the user visits "/picks"
    Then the user sees unavailable Picks guidance
    And the user sees a path back to event discovery

  @automation
  @mobile-web
  @p2
  Scenario: Mobile web user sees Picks page content without layout overflow
    Given the user uses a mobile web viewport
    When the user visits "/picks"
    Then the user sees Picks page heading
    And the user sees pick cards stacked in one column
    And the user sees sign-up call to action without horizontal scrolling
