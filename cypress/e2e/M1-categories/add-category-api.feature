@M1 @api
Feature: Adding a category through the API
  SRS 6.3.2 (rules and messages) and 4.7 (one message per field).

  Background:
    Given the admin is logged in

  @M1-API-01 @224057H-TC-001
  Scenario: A category without a parent becomes a main category
    When the admin adds the main category "Bulbs"
    Then the response status should be 201
    And the response message should be "Category created successfully"
    And the category "Bulbs" is a main category

  @M1-API-02 @224057H-TC-002
  Scenario: A category can be added under a main category
    Given these categories exist:
      | name   | parent |
      | Indoor |        |
    When the admin adds the category "Succulent" under "Indoor"
    Then the response status should be 201
    And the response message should be "Category created successfully"
    And the category "Succulent" is under "Indoor"

  @M1-API-07 @224057H-TC-007
  Scenario: The same name can be used again under another main category
    Given these categories exist:
      | name    | parent |
      | Indoor  |        |
      | Outdoor |        |
      | Palms   | Indoor |
    When the admin adds the category "Palms" under "Outdoor"
    Then the response status should be 201
    And the response data should be:
      | name       | Palms   |
      | parentName | Outdoor |
