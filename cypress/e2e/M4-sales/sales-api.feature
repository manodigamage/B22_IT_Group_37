@M4 @api
Feature: Sales management through the Admin API

  Background:
    Given the admin is logged in

  @M4-API-01 @224218E-TC-091
  Scenario: Only available plants are offered for sale in alphabetical order
    Given these plants exist:
      | name | quantity |
      | Mint | 1        |
      | Fern | 0        |
      | Aloe | 5        |
    When the admin requests plants available for sale
    Then the response status should be 200
    And the available plants from this scenario are:
      | plant | stock |
      | Aloe  | 5     |
      | Mint  | 1     |

  @M4-API-02 @224218E-TC-092
  Scenario: Selling the remaining stock records the price and leaves no units
    Given these plants exist:
      | name | price | quantity |
      | Aloe | 12.50 | 3        |
    When the admin requests a sale of 3 units of "Aloe"
    Then the response status should be 201
    And the response message should be "Sale completed successfully"
    And the response data should be:
      | plantName  | Aloe  |
      | customer   | Admin |
      | quantity   | 3     |
      | unitPrice  | 12.50 |
      | totalPrice | 37.50 |
    And "Aloe" has 0 units left and 1 recorded sale

  @M4-API-03 @224218E-TC-093
  Scenario: A sale requires a plant
    Given the sales count is recorded
    When the admin requests a sale without a plant
    Then the response status should be 400
    And the response field "errors.plantId" should be "Plant is required"
    And the sales count is unchanged

  @M4-API-04 @224218E-TC-094
  Scenario: A deleted plant cannot be sold
    Given the plant "Fern" has been removed
    And the sales count is recorded
    When the admin requests a sale of 1 unit of "Fern"
    Then the response status should be 400
    And the response field "errors.plantId" should be "Plant not found"
    And the sales count is unchanged

  @M4-API-05
  Scenario Outline: A sale of <quantity> units fails the positive whole number rule
    Given these plants exist:
      | name | quantity |
      | Mint | <stock>  |
    When the admin requests a sale of <quantity> units of "Mint"
    Then the response status should be 400
    And the response field "errors.quantity" should be "<message>"
    And "Mint" has <stock> units left and 0 recorded sales

    @224218E-TC-095
    Examples: Fractional quantity
      | quantity | stock | message                         |
      | 1.5      | 5     | Quantity must be a whole number |

    @M4-API-06 @224218E-TC-096
    Examples: Zero quantity
      | quantity | stock | message                         |
      | 0        | 4     | Quantity must be greater than 0 |

  @M4-API-07 @224218E-TC-097
  Scenario: An out-of-stock sale is refused without changing inventory
    Given these plants exist:
      | name | quantity |
      | Mint | 0        |
    When the admin requests a sale of 1 unit of "Mint"
    Then the response status should be 409
    And the response message should be "This plant is out of stock"
    And "Mint" has 0 units left and 0 recorded sales

  @M4-API-08 @224218E-TC-098
  Scenario: The first sales page lists recent customers newest first
    Given an admin sale of "Aloe" followed by a client purchase of "Mint"
    When the sales list is requested
    Then the response status should be 200
    And the response data should be:
      | page | 1  |
      | size | 10 |
    And the latest sales are:
      | plant | customer |
      | Mint  | user     |
      | Aloe  | Admin    |

  @M4-API-09 @224218E-TC-099
  Scenario Outline: The sales list accepts an upper bound of <date>
    Given an admin sale of 1 unit of "Mint" from 5 at 10
    And the sales count is recorded
    When sales through "<date>" are requested
    Then the response status should be 200
    And the response message should be "Sales retrieved successfully"
    And the page contains the latest sale of "Mint" and counts all recorded sales

    Examples:
      | date       |
      | 9999-12-30 |
      | 9999-12-31 |

  @M4-API-10 @224218E-TC-100
  Scenario: Equal date bounds include the Sri Lanka sale day and exclude adjacent days
    Given an admin sale of "Aloe" followed by a client purchase of "Mint"
    When sales are requested for the local day of the latest sale
    Then the response status should be 200
    And only this scenario's sales on that day are returned
    And the adjacent days exclude those sales

  @M4-API-11 @224218E-TC-101
  Scenario: The start of a sales period cannot follow its end
    When sales from "2026-11-21" to "2026-11-20" are requested
    Then the response status should be 400
    And the response message should be "soldFrom must be on or before soldTo"

  @M4-API-12 @224218E-TC-102
  Scenario: Guests cannot read sales
    Given nobody is logged in
    When the sales list is requested
    Then the response status should be 401
    And the response message should be "Authentication required"
    And the response field "data" should not exist

  @M4-API-13 @224218E-TC-103
  Scenario: Restoring stock above the signed integer limit never makes it negative
    Given an admin sale of 5 units of "Mint" from 10 at 10
    And the quantity of "Mint" changes to 2147483647
    When the admin deletes the recorded sale of "Mint"
    Then the response status should be 200
    And the response message should be "Sale deleted successfully"
    And "Mint" has nonnegative stock and no remaining sales

  @M4-API-14 @224218E-TC-104
  Scenario: Deleting a client purchase restores stock and removes both records
    # Set the required pre-deletion stock independently of the purchase deduction defect (BUG-14).
    Given a client purchase of 2 units of "Mint" with 3 units remaining
    When the admin deletes the recorded sale of "Mint"
    Then the response status should be 200
    And the response message should be "Sale deleted successfully"
    And "Mint" has 5 units left and 0 recorded sales
    And the deleted sale is absent from the client's purchases

  @M4-API-15 @224218E-TC-105
  Scenario: Deleting a missing sale leaves the sales count unchanged
    Given an admin sale of 2 units of "Mint" from 5 at 10
    And the recorded sale of "Mint" has already been deleted
    When the admin repeats the deletion of that sale
    Then the response status should be 404
    And the response message should be "Sale not found"
    And the sales count is unchanged

  @M4-API-16 @known-bug @BUG-09
  Scenario: A leap day with no matching sales returns an empty page
    Given the following day "2024-03-01" has no matching sales
    When sales from "2024-02-29" to "2024-02-29" are requested
    Then the response status should be 200
    And the response list "data.content" should have 0 items
