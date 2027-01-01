@M6 @api
Feature: M6 - Buy Plant, My Purchases and Admin Dashboard (API)

  @M6-API-01 @224189M-TC-151
  Scenario: Buy info returns the exact available stock and unit price for an in-stock plant
    Given a client is logged in
    And these plants exist:
      | name         | price   | quantity |
      | Buyinfo Fern | 1500.00 | 12       |
    When the purchase details of "Buyinfo Fern" are requested
    Then the response status should be 200
    And the response message should be "Purchase details retrieved successfully"
    And the purchase details show "Buyinfo Fern" at unit price 1500.00 with 12 in stock

  @M6-API-02 @224189M-TC-152
  Scenario: Buy info reports zero available stock and marks a depleted plant as out of stock
    Given a client is logged in
    And these plants exist:
      | name            | price  | quantity |
      | Zero Stock Fern | 800.00 | 0        |
    When the purchase details of "Zero Stock Fern" are requested
    Then the response status should be 200
    And the response message should be "Purchase details retrieved successfully"
    And the purchase details show "Zero Stock Fern" as out of stock with 0 available

  @M6-API-03 @224189M-TC-153
  Scenario: Buy info for an unknown plant ID returns Plant not found
    Given a client is logged in
    When the purchase details of "999999" are requested
    Then the response status should be 404
    And the response message should be "Plant not found"

  @M6-API-04 @224189M-TC-154
  Scenario Outline: Buy info is refused when <caller> requests it
    Given these plants exist:
      | name         | price   | quantity |
      | Buyinfo Fern | 1500.00 | 12       |
    And <caller> is logged in
    When the purchase details of "Buyinfo Fern" are requested
    Then the response status should be <status>
    And the response message should be "<message>"

    Examples:
      | caller    | status | message                                            |
      | nobody    | 401    | Authentication required                            |
      | the admin | 403    | You do not have permission to access this resource |

  @M6-API-05 @224189M-TC-155 @known-bug @BUG-14
  Scenario: Buying a plant within stock reduces available stock and records the sale in Admin Sales
    Given a client is logged in
    And these plants exist:
      | name          | price   | quantity |
      | Purchase Fern | 1500.00 | 12       |
    When the client purchases 3 of "Purchase Fern"
    Then the response status should be 201
    And the response message should be "Purchase completed successfully."
    And the purchase of 3 "Purchase Fern" at 1500.00 totaling 4500.00 in UTC leaves 9 in stock and a sale for "user"

  @M6-API-06 @224189M-TC-156 @known-bug @BUG-14
  Scenario: Buying the last remaining unit leaves zero stock and marks the plant out of stock
    Given a client is logged in
    And these plants exist:
      | name           | price  | quantity |
      | Last Unit Fern | 300.00 | 1        |
    When the client purchases 1 of "Last Unit Fern"
    Then the response status should be 201
    And the response message should be "Purchase completed successfully."
    And the purchase total is 300.00 and "Last Unit Fern" is now out of stock with 0 available

  @M6-API-07 @224189M-TC-157
  Scenario: A purchase above available stock is rejected without deducting stock
    Given these clients exist:
      | name  |
      | Kasun |
    And the client "Kasun" is logged in
    And these plants exist:
      | name             | price  | quantity |
      | Three Stock Fern | 450.00 | 3        |
    When the client purchases 4 of "Three Stock Fern"
    Then the response status should be 400
    And the quantity error is "Only 3 items available in stock" with "Three Stock Fern" stock still 3 and 0 purchases

  @M6-API-08 @224189M-TC-158
  Scenario: Buying an out-of-stock plant is rejected with an out-of-stock conflict
    Given these clients exist:
      | name  |
      | Kasun |
    And the client "Kasun" is logged in
    And these plants exist:
      | name            | price  | quantity |
      | Zero Stock Fern | 800.00 | 0        |
    When the client purchases 1 of "Zero Stock Fern"
    Then the response status should be 409
    And the response message is "This plant is out of stock" with "Zero Stock Fern" stock still 0 and 0 purchases

  @M6-API-09 @224189M-TC-159
  Scenario Outline: A purchase with <problem> is rejected with one field validation message
    Given these clients exist:
      | name  |
      | Kasun |
    And the client "Kasun" is logged in
    And these plants exist:
      | name            | price  | quantity |
      | Validation Fern | 100.00 | 20       |
    When a raw purchase is submitted with plant "<plant>" and quantity "<quantity>"
    Then the response status should be 400
    And the validation field "<field>" reports "<error>" with "Validation Fern" stock still 20 and 0 purchases

    Examples:
      | problem            | plant           | quantity  | field    | error                           |
      | missing quantity   | Validation Fern | (omitted) | quantity | Quantity is required            |
      | zero quantity      | Validation Fern | 0         | quantity | Quantity must be greater than 0 |
      | negative quantity  | Validation Fern | -1        | quantity | Quantity must be greater than 0 |
      | decimal quantity   | Validation Fern | 2.5       | quantity | Quantity must be a whole number |
      | text quantity      | Validation Fern | two       | quantity | Quantity must be a whole number |
      | missing plant      | (omitted)       | 2         | plantId  | Plant is required               |
      | non-numeric plant  | abc             | 2         | plantId  | Plant must be a valid plant ID  |
      | unknown plant ID   | 999999          | 2         | plantId  | Plant not found                 |

  @M6-API-10 @224189M-TC-159 @known-bug @BUG-16
  Scenario: A purchase with zero quantity for an out-of-stock plant reports both field errors
    Given these clients exist:
      | name  |
      | Kasun |
    And the client "Kasun" is logged in
    And these plants exist:
      | name     | price  | quantity |
      | Sold Out | 100.00 | 0        |
    When a raw purchase is submitted with plant "Sold Out" and quantity "0"
    Then the response status should be 400
    And the response reports quantity error "Quantity must be greater than 0" and plant error "This plant is out of stock" with 0 purchases

  @M6-API-11 @224189M-TC-159 @known-bug @BUG-14
  Scenario: A purchase with a numeric text quantity succeeds and deducts only that quantity
    Given these clients exist:
      | name  |
      | Kasun |
    And the client "Kasun" is logged in
    And these plants exist:
      | name            | price  | quantity |
      | Validation Fern | 100.00 | 20       |
    When a raw purchase is submitted with plant "Validation Fern" and text quantity "3"
    Then the response status should be 201
    And "Validation Fern" stock is 17 and the client has 1 purchase

  @M6-API-12 @224189M-TC-160 @known-bug @BUG-06
  Scenario: My Purchases returns only the logged-in client's purchases newest first on page 1
    Given a client "m6listuser" with 4 purchases and another client "m6otheruser" with 1 purchase exist
    And the client "m6listuser" is logged in
    When the client requests their purchases
    Then the response status should be 200
    And the response message should be "Purchases retrieved successfully"
    And the purchases page metadata is page 1 of 1 with size 10 and 4 own purchases newest first

  @M6-API-13 @224189M-TC-161 @known-bug @BUG-06
  Scenario: My Purchases returns the second and final page when requested with page 2 and size 2
    Given a client "m6listuser" has 4 purchases suited for sorting checks
    And the client "m6listuser" is logged in
    When the client requests their purchases with page "2" and size "2"
    Then the response status should be 200
    And the purchases response is the last page with the 2 oldest purchases

  @M6-API-14 @224189M-TC-161
  Scenario Outline: My Purchases sorts the client's purchases by <sortBy> in <sortDir> order
    Given a client "m6listuser" has 4 purchases suited for sorting checks
    And the client "m6listuser" is logged in
    When the client requests their purchases sorted by "<sortBy>" "<sortDir>"
    Then the response status should be 200
    And the returned purchases are ordered by "<sortBy>" "<sortDir>"

    Examples:
      | sortBy     | sortDir |
      | totalPrice | asc     |
      | plantName  | desc    |
      | quantity   | asc     |

  @M6-API-15 @224189M-TC-161
  Scenario: My Purchases returns an empty list for page 99 beyond the available pages
    Given a client "m6listuser" has 4 purchases suited for sorting checks
    And the client "m6listuser" is logged in
    When the client requests their purchases with page "99" and size "10"
    Then the response status should be 200
    And the response list "data.content" should have 0 items

  @M6-API-16 @224189M-TC-162
  Scenario Outline: My Purchases rejects invalid query parameter <param> set to <value>
    Given these clients exist:
      | name       |
      | m6listuser |
    And the client "m6listuser" is logged in
    When the client requests their purchases with parameter "<param>" set to "<value>"
    Then the response status should be 400
    And the query error for "<param>" starts with "<message>"

    Examples:
      | param   | value | message                                   |
      | page    | 0     | Page must be 1 or greater                 |
      | size    | 101   | Size must be between 1 and 100            |
      | size    | 0     | Size must be between 1 and 100            |
      | sortBy  | price | Invalid sortBy value. Allowed:            |
      | sortDir | up    | Invalid sortDir value. Allowed: asc, desc |

  @M6-API-17 @224189M-TC-162 @known-bug @BUG-17
  Scenario: My Purchases returns an empty list for a very large page number
    Given these clients exist:
      | name       |
      | m6listuser |
    And the client "m6listuser" is logged in
    When the client requests their purchases with page "214748366" and size "10"
    Then the response status should be 200
    And the response list "data.content" should have 0 items

  @M6-API-18 @224189M-TC-163
  Scenario: Every Dashboard summary count matches the corresponding Admin list endpoint
    Given the admin is logged in
    And M6 dashboard seed records exist
    When the dashboard summary is requested
    Then the response status should be 200
    And the response message should be "Dashboard summary retrieved successfully"
    And every dashboard summary count matches the admin lists

  @M6-API-19 @224189M-TC-164
  Scenario: Dashboard low stock counts quantities below 5 including 0 and revenue sums Admin and Client sales
    Given the admin is logged in
    And the current dashboard summary is recorded before adding low-stock plants and sales
    When the dashboard summary is requested
    Then the response status should be 200
    And dashboard low stock rose by 2 while sales rose by 2 and revenue rose by 2400.00

  @M6-API-20 @224189M-TC-165
  Scenario Outline: The Dashboard summary endpoint rejects requests from <caller>
    Given <caller> is logged in
    When the dashboard summary is requested
    Then the response status should be <status>
    And the response message should be "<message>"

    Examples:
      | caller   | status | message                                            |
      | nobody   | 401    | Authentication required                            |
      | a client | 403    | You do not have permission to access this resource |
