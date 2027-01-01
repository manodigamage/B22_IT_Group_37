@M1 @api
Feature: The lowest plant price through the API
  SRS 6.4.2: the price must be greater than 0. BUG-02 is about adding and editing a plant.
  Adding a plant with price 0 is TC-064 in Module 3, so this feature covers editing.

  @M1-API-18 @known-bug @BUG-02
  Scenario: The price of a plant cannot be lowered to 0
    Given the admin is logged in
    And these plants exist:
      | name | price |
      | Fern | 12.50 |
    When the admin lowers the price of "Fern" to 0
    Then the response status should be 400
    And the response field "errors.price" should be "Price must be greater than 0"
    And the plant "Fern" still costs 12.50
