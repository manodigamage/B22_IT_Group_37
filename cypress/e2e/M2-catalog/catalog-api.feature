@M2 @api
Feature: Plant Catalog and Category Lists - API

  @M2-API-01 @224143T-TC-031
  Scenario: The public catalog returns twelve plants on its first page
    Given 13 plants exist
    When the public catalog is requested
    Then the response status should be 200
    And the response message should be "Plants retrieved successfully"
    And the response list "data.content" should have 12 items

  @M2-API-02 @224143T-TC-032
  Scenario: Public catalog search matches part of a name in any letter case
    Given these plants exist:
      | name      |
      | Aloe Vera |
      | Aloe Blue |
      | Fern      |
    When the public catalog is searched for "aLoE"
    Then the response status should be 200
    And the response message should be "Plants retrieved successfully"
    And the catalog results are exactly "Aloe Blue" and "Aloe Vera"

  @M2-API-03 @224143T-TC-033
  Scenario: Filtering the public catalog by a main category includes its sub-categories
    Given these categories exist:
      | name      | parent  |
      | Indoor    |         |
      | Palms     | Indoor  |
      | Succulent | Indoor  |
      | Outdoor   |         |
      | Herbs     | Outdoor |
    And these plants exist:
      | name      | category  |
      | Aloe Blue | Palms     |
      | Aloe Vera | Succulent |
      | Fern      | Herbs     |
    When the public catalog is filtered by the category "Indoor"
    Then the response status should be 200
    And the catalog results are exactly "Aloe Blue" and "Aloe Vera"

  @M2-API-04 @224143T-TC-034
  Scenario: A very long public catalog search returns the standard empty response
    Given nobody is logged in
    When the public catalog is searched with 9000 repeated letters
    Then the response status should be 200
    And the response message should be "Plants retrieved successfully"
    And the response list "data.content" should have 0 items

  @M2-API-05 @224143T-TC-035
  Scenario: A Client cannot access the Admin sub-category list
    Given a client is logged in
    When the Admin sub-category list is requested
    Then the response status should be 403
    And the response message should be "You do not have permission to access this resource"

  @M2-API-06 @224143T-TC-036
  Scenario: Filtering the public catalog by a sub-category returns only its plants
    Given these categories exist:
      | name      | parent  |
      | Indoor    |         |
      | Palms     | Indoor  |
      | Succulent | Indoor  |
      | Outdoor   |         |
      | Herbs     | Outdoor |
    And these plants exist:
      | name      | category  |
      | Aloe Blue | Palms     |
      | Aloe Vera | Succulent |
      | Fern      | Herbs     |
    When the public catalog is filtered by the category "Palms"
    Then the response status should be 200
    And the catalog results are exactly "Aloe Blue"

  @M2-API-07 @224143T-TC-037
  Scenario: A public catalog page beyond the last page returns an empty list
    Given nobody is logged in
    When the public catalog page 178956972 is requested
    Then the response status should be 200
    And the response message should be "Plants retrieved successfully"
    And the response list "data.content" should have 0 items

  @M2-API-08 @224143T-TC-038
  Scenario: The public catalog rejects a page size above one hundred
    Given nobody is logged in
    When the public catalog is requested with page size 101
    Then the response status should be 400
    And the response message should be "Size must be between 1 and 100"

  @M2-API-09 @224143T-TC-039
  Scenario: The Admin main-category list excludes the requested category
    Given these categories exist:
      | name    |
      | Alpine  |
      | Indoor  |
      | Outdoor |
    And the admin is logged in
    When the Admin main-category list excludes "Indoor"
    Then the response status should be 200
    And the response message should be "Main categories retrieved successfully"
    And the Admin main-category results include "Alpine" and "Outdoor" but not "Indoor"

  @M2-API-10 @224143T-TC-040
  Scenario: Public plant details include the plant category price and stock
    Given these categories exist:
      | name      | parent |
      | Indoor    |        |
      | Succulent | Indoor |
    And these plants exist:
      | name      | category  | price  | quantity |
      | Aloe Vera | Succulent | 250.00 | 3        |
    When the public details for "Aloe Vera" are requested
    Then the response status should be 200
    And the response message should be "Plant retrieved successfully"
    And the plant details show the path "Indoor > Succulent", price 250, stock label "Only 3 left", 3 available and buying enabled

  @M2-API-11 @224143T-TC-041
  Scenario: Public details for an unknown plant return Plant not found
    Given nobody is logged in
    When public details for plant "99999" are requested
    Then the response status should be 404
    And the response message should be "Plant not found"

  @M2-API-12 @224143T-TC-042
  Scenario: Public details mark a plant with no stock as out of stock
    Given these plants exist:
      | name     | quantity |
      | Dry Fern | 0        |
    When the public details for "Dry Fern" are requested
    Then the response status should be 200
    And the response message should be "Plant retrieved successfully"
    And the plant details show "Out of Stock", no available quantity and buying disabled

  @M2-API-13 @224143T-TC-043
  Scenario: The public category list preserves the main and sub-category hierarchy
    Given these categories exist:
      | name    | parent  |
      | Indoor  |         |
      | Outdoor |         |
      | Alpine  |         |
      | Herbs   | Outdoor |
      | Palms   | Indoor  |
      | Ferns   | Indoor  |
    When the public category hierarchy is requested
    Then the response status should be 200
    And the response message should be "Categories retrieved successfully"
    And the public category hierarchy contains "Indoor", "Outdoor", and "Alpine" as main categories
    And the category results place "Ferns" and "Palms" under "Indoor" and "Herbs" under "Outdoor"
    And "Alpine" has no sub-categories

  @M2-API-14 @224143T-TC-044
  Scenario: The Admin main-category list contains only main categories
    Given these categories exist:
      | name    | parent  |
      | Indoor  |         |
      | Outdoor |         |
      | Alpine  |         |
      | Herbs   | Outdoor |
      | Palms   | Indoor  |
      | Ferns   | Indoor  |
    And the admin is logged in
    When the Admin main-category list is requested
    Then the response status should be 200
    And the response message should be "Main categories retrieved successfully"
    And the Admin main-category results are "Alpine", "Indoor", and "Outdoor" only

  @M2-API-15 @224143T-TC-045
  Scenario: The Admin sub-category list contains each sub-category with its parent
    Given these categories exist:
      | name    | parent  |
      | Indoor  |         |
      | Outdoor |         |
      | Alpine  |         |
      | Herbs   | Outdoor |
      | Palms   | Indoor  |
      | Ferns   | Indoor  |
    And the admin is logged in
    When the Admin sub-category list is requested
    Then the response status should be 200
    And the response message should be "Sub-categories retrieved successfully"
    And the category results place "Ferns" and "Palms" under "Indoor" and "Herbs" under "Outdoor"

  @M2-API-16 @known-bug @BUG-05
  Scenario: Deactivating a Client invalidates its token on Admin category endpoints
    Given these clients exist:
      | name     |
      | Affected |
    And the client "Affected" is logged in
    And the admin deactivates Client "Affected"
    When the deactivated Client requests the Admin category lists
    Then both Admin category-list requests are rejected because the Client is inactive
