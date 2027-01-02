@M2 @ui
Feature: Plant Catalog and Plant Details - UI

  @M2-UI-01 @224143T-TC-046
  Scenario: Opening the Client App leads to the Plant Catalog
    Given nobody is logged in
    When the Client App is opened
    Then the "Plant Catalog" page is shown

  @M2-UI-02 @224143T-TC-047
  Scenario: The last plant appears by itself on catalog page two
    Given 13 plants exist
    And the "Plant Catalog" page is open with only this scenario's data
    When page 2 of the list is opened
    Then the list shows exactly:
      | Name    |
      | Plant13 |

  @M2-UI-03 @224143T-TC-048
  Scenario: Catalog search finds part of a plant name in any letter case
    Given a client is logged in
    And these plants exist:
      | name      |
      | Aloe Vera |
      | Blue Vera |
      | Fern      |
    And the "Plant Catalog" page is open with only this scenario's data
    When the list is searched for "vErA {tag}"
    Then the list shows exactly:
      | Name      |
      | Aloe Vera |
      | Blue Vera |

  @M2-UI-04 @224143T-TC-049
  Scenario: The catalog category filter shows main categories and their sub-categories
    Given these categories exist:
      | name    | parent  |
      | Indoor  |         |
      | Outdoor |         |
      | Ferns   | Indoor  |
      | Palms   | Indoor  |
      | Herbs   | Outdoor |
    And the "Plant Catalog" page is open with only this scenario's data
    When the catalog category choices are inspected
    Then the catalog category choices include "Indoor", "Outdoor", "Ferns", "Palms", and "Herbs"

  @M2-UI-05 @224143T-TC-050
  Scenario: Filtering by a main category includes plants from each of its sub-categories
    Given a client is logged in
    And these categories exist:
      | name    | parent |
      | Indoor  |        |
      | Ferns   | Indoor |
      | Palms   | Indoor |
      | Outdoor |        |
      | Herbs   | Outdoor |
    And these plants exist:
      | name        | category |
      | Boston Fern | Ferns    |
      | Areca Palm  | Palms    |
      | Thyme       | Herbs    |
    And the "Plant Catalog" page is open with only this scenario's data
    When the catalog is filtered by the main category "Indoor"
    Then the list shows exactly:
      | Name        |
      | Areca Palm  |
      | Boston Fern |

  @M2-UI-06 @224143T-TC-051
  Scenario: Catalog plants are ordered by price from lowest to highest
    Given these plants exist:
      | name | price  |
      | Aloe | 250.00 |
      | Palm | 175.00 |
      | Fern | 100.00 |
    And the "Plant Catalog" page is open with only this scenario's data
    When the catalog is sorted by price from lowest to highest
    Then the list shows exactly:
      | Name |
      | Fern |
      | Palm |
      | Aloe |

  @M2-UI-07 @224143T-TC-052
  Scenario: A catalog search with no matches shows the empty-result message
    Given the "Plant Catalog" page is open with only this scenario's data
    When the list is searched for "ZzzPlant {tag}"
    Then the text "No plants found" should be visible

  @M2-UI-08 @224143T-TC-053 @known-bug @BUG-04
  Scenario: A plant with no stock cannot be bought from the catalog
    Given these plants exist:
      | name     | quantity |
      | Dry Fern | 0        |
    And the "Plant Catalog" page is open with only this scenario's data
    When the catalog card for "Dry Fern" is inspected
    Then "Dry Fern" is marked out of stock and its Buy button is disabled

  @M2-UI-09 @224143T-TC-054
  Scenario: A plant with four in stock shows the orange low-stock badge
    Given a client is logged in
    And these plants exist:
      | name | quantity |
      | Palm | 4        |
    And the "Plant Catalog" page is open with only this scenario's data
    When the stock badge for "Palm" is inspected
    Then "Palm" shows the orange stock badge "Only 4 left"

  @M2-UI-10 @224143T-TC-055
  Scenario: A guest who buys a plant returns to that plant after signing in
    Given nobody is logged in
    And these plants exist:
      | name      | quantity |
      | Aloe Vera | 5        |
    And the "Plant Catalog" page is open with only this scenario's data
    When the guest signs in after choosing Buy for "Aloe Vera"
    Then the Buy Plant page for "Aloe Vera" is shown

  @M2-UI-11 @224143T-TC-056
  Scenario: A plant with five in stock shows the green In Stock badge
    Given a client is logged in
    And these plants exist:
      | name | quantity |
      | Fern | 5        |
    And the "Plant Catalog" page is open with only this scenario's data
    When the stock badge for "Fern" is inspected
    Then "Fern" shows the green stock badge "In Stock"

  @M2-UI-12 @224143T-TC-057
  Scenario: Catalog prices display two decimal places
    Given these plants exist:
      | name      | price |
      | Aloe Vera | 12.50 |
    And the "Plant Catalog" page is open with only this scenario's data
    When the price for "Aloe Vera" is inspected
    Then the catalog price for "Aloe Vera" displays "12.50"

  @M2-UI-13 @224143T-TC-058
  Scenario: Choosing a plant name opens that plant's details
    Given these plants exist:
      | name      |
      | Aloe Vera |
    And the "Plant Catalog" page is open with only this scenario's data
    When the plant details for "Aloe Vera" are opened from the catalog
    Then the Plant Details page for "Aloe Vera" is shown

  @M2-UI-14 @224143T-TC-059
  Scenario: Back to Catalog returns from plant details to the catalog
    Given a client is logged in
    And these plants exist:
      | name      |
      | Aloe Vera |
    And the Plant Details page for "Aloe Vera" is open
    When Back to Catalog is chosen
    Then the "Plant Catalog" page is shown

  @M2-UI-15 @224143T-TC-060
  Scenario: Plant details for an unknown ID show Plant not found
    Given nobody is logged in
    When the Plant Details page for "99999" is open
    Then the text "Plant not found" should be visible
