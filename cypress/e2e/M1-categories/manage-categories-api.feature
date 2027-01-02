@M1 @api
Feature: Finding, moving and deleting categories through the API
  SRS 4.8 (search), 6.3.1 (delete) and 6.3.2 (parent rules).

  Background:
    Given the admin is logged in

  @M1-API-05 @224057H-TC-005
  Scenario: A category that does not exist is not found
    When the category "999999" is requested
    Then the response status should be 404
    And the response message should be "Category not found"

  @M1-API-15 @224057H-TC-015
  Scenario: The search finds part of a name in any letter case
    Given these categories exist:
      | name  |
      | Pines |
      | Vines |
      | Ferns |
    When the categories are searched for "INES {TAG}"
    Then the response status should be 200
    And the response message should be "Categories retrieved successfully"
    And the categories found are "Pines" and "Vines"

  @M1-API-10 @224057H-TC-010
  Scenario: A main category with sub-categories cannot be moved under another one
    Given these categories exist:
      | name    | parent |
      | Indoor  |        |
      | Outdoor |        |
      | Cactus  | Indoor |
    When the admin moves the category "Indoor" under "Outdoor"
    Then the response status should be 400
    And the response field "errors.parentId" should be "A category with sub-categories cannot be moved under another category"
    And the category "Indoor" is still a main category

  @M1-API-17
  Scenario: A category cannot be its own parent
    Given these categories exist:
      | name   |
      | Indoor |
    When the admin moves the category "Indoor" under "Indoor"
    Then the response status should be 400
    And the response field "errors.parentId" should be "A category cannot be its own parent"
    And the category "Indoor" is still a main category

  @M1-API-11 @224057H-TC-011
  Scenario: A category with a sub-category cannot be deleted
    Given these categories exist:
      | name   | parent |
      | Shrubs |        |
      | Roses  | Shrubs |
    When the admin deletes the category "Shrubs"
    Then the response status should be 409
    And the response message should be "Category cannot be deleted because it has 1 sub-category."
    And the category "Shrubs" is still a main category

  @M1-API-12 @224057H-TC-012
  Scenario: A category with plants cannot be deleted
    Given these categories exist:
      | name   | parent |
      | Indoor |        |
      | Ferns  | Indoor |
    And these plants exist:
      | name        | category |
      | Boston Fern | Ferns    |
      | Maidenhair  | Ferns    |
    When the admin deletes the category "Ferns"
    Then the response status should be 409
    And the response message should be "Category cannot be deleted because it has 2 plants."
    And the category "Ferns" is still under "Indoor"

  @M1-API-13 @224057H-TC-013
  Scenario: An unused category can be deleted
    Given these categories exist:
      | name |
      | Temp |
    When the admin deletes the category "Temp"
    Then the response status should be 200
    And the response message should be "Category deleted successfully"
    And the category "Temp" no longer exists
