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

  @M1-API-03 @224057H-TC-003
  Scenario Outline: A name of <length> letters is refused
    When the admin adds a category with the exact name "<name>"
    Then the response status should be 400
    And the response message should be "Validation failed"
    And the response field "errors.name" should be "Category name must be between 3 and 10 characters"
    And no category is called "<name>"

    Examples: just outside the limits of 3 and 10
      | length | name        |
      | 2      | Ab          |
      | 11     | Abcdefghijk |

  @M1-API-16
  Scenario Outline: A name of <length> letters is accepted
    When the admin adds a category with the exact name "<name>"
    Then the response status should be 201
    And the response message should be "Category created successfully"

    Examples: just inside the limits of 3 and 10
      | length | name          |
      | 3      | {rand:3}      |
      | 10     | {rand:6}{tag} |

  # This one depends on timing: it fails in most runs, but not in all of them.
  @M1-API-04 @224057H-TC-004 @known-bug @BUG-16
  Scenario: Only one category is saved when four equal requests arrive at the same moment
    When 4 requests add the main category "Race" at the same moment
    Then 1 request gets 201 and 3 requests get 409
    And only one category is called "Race"

  @M1-API-06 @224057H-TC-006
  Scenario: The same name in capitals is a duplicate
    Given these categories exist:
      | name   |
      | Indoor |
    When the admin adds the main category "Indoor" in capitals
    Then the response status should be 409
    And the response field "errors.name" should be "Category name already exists"
    And only one category is called "Indoor"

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

  @M1-API-08 @224057H-TC-008
  Scenario: A sub-category cannot be the parent of a new category
    Given these categories exist:
      | name   | parent |
      | Indoor |        |
      | Cactus | Indoor |
    When the admin adds the category "Mini" under "Cactus"
    Then the response status should be 400
    And the response field "errors.parentId" should be "Parent category must be a main category"
    And no category is called "Mini"

  @M1-API-09 @224057H-TC-009 @known-bug @BUG-17
  Scenario: A wrong name and a wrong parent are both reported
    When the admin adds a category with the exact name "Ab" under "999999"
    Then the response status should be 400
    And the response field "errors.name" should be "Category name must be between 3 and 10 characters"
    And the response field "errors.parentId" should be "Parent category not found"
