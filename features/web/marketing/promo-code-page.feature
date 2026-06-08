@web
@marketing
@promo
Feature: Web promo code page

  Background:
    Given the user visits the promo-code page

  @automation
  @smoke
  @p2
  Scenario: User sees promo-code page content
    Then the user sees promo-code page heading
    And the user sees coupon content
    And the user sees offer terms summary
    And the user sees app download call to action

  @automation
  @p2
  Scenario: User opens a coupon detail from the promo-code page
    Given the user sees promo-code coupon content
    When the user opens a coupon
    Then the user sees coupon detail content
    And the user sees offer terms
    And the user sees redemption guidance

  @automation
  @p2
  Scenario: User follows promo-code page call to action
    Given the user sees promo-code page content
    When the user follows the app download call to action
    Then the user reaches the app download destination
    And the user returns to the promo-code page from browser back

  # NEEDS a deterministic promo-offer fixture or product hook before this can move back to @automation.
  @manual
  @p2
  Scenario: User sees empty-state guidance when no promo-code offers exist
    Given no active promo-code offers exist
    When the user visits the promo-code page
    Then the user sees empty promo-code guidance
    And the user sees a promo-code path back to event discovery

  @automation
  @mobile-web
  @p2
  Scenario: Mobile web user sees promo-code page content without layout overflow
    Given the user uses a mobile web viewport for the promo-code page
    When the user visits the promo-code page
    Then the user sees promo-code page heading
    And the user sees coupon content stacked in one column
    And the user sees app download call to action without horizontal scrolling
