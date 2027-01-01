@M6 @ui
Feature: M6 - Buy Plant, My Purchases and Admin Dashboard (UI)

  @M6-UI-01 @224189M-TC-166
  Scenario: The Buy Plant page shows plant details, exact stock, default quantity 1 and total price
    Given a client is logged in
    And these plants exist:
      | name         | price   | quantity |
      | Buyinfo Fern | 1500.00 | 12       |
    When the "Buy Plant" page for "Buyinfo Fern" is opened
    Then the Buy Plant card displays "Buyinfo Fern" with unit price "1,500.00", stock "12" and total "1,500.00"
    And the "Quantity" field contains "1"
    And purchase confirmation is enabled

  @M6-UI-02 @224189M-TC-167
  Scenario: Total Price on the Buy Plant page updates live without reloading when quantity changes
    Given a client is logged in
    And these plants exist:
      | name         | price   | quantity |
      | Buyinfo Fern | 1500.00 | 12       |
    And the "Buy Plant" page for "Buyinfo Fern" is open
    When the purchase quantity is changed to "3" and then "5"
    Then Total Price updated to "4,500.00" and then "7,500.00" without reloading the page

  @M6-UI-03 @224189M-TC-168 @known-bug @BUG-14
  Scenario: A confirmed purchase reduces stock, redirects to My Purchases and appears in Admin Sales
    Given a client is logged in
    And these plants exist:
      | name          | price   | quantity |
      | Purchase Fern | 1500.00 | 12       |
    When the client buys "2" of "Purchase Fern" on the Buy Plant page
    Then the "My Purchases" page is shown
    And the message "Purchase completed successfully." is shown
    And My Purchases lists 2 of "Purchase Fern" for "3,000.00", leaving stock 10 and an Admin sale for "user"

  @M6-UI-04 @224189M-TC-169
  Scenario: Opening Buy Plant for an out-of-stock plant shows the out-of-stock banner and disables confirmation
    Given a client is logged in
    And these plants exist:
      | name            | price  | quantity |
      | Zero Stock Fern | 800.00 | 0        |
    When the "Buy Plant" page for "Zero Stock Fern" is opened
    Then the text "This plant is out of stock" should be visible
    And purchase confirmation is disabled

  @M6-UI-05 @224189M-TC-170
  Scenario: Opening Buy Plant for an unknown plant ID displays Plant not found
    Given a client is logged in
    When the "Buy Plant" page for "999999" is opened
    Then the text "Plant not found" should be visible

  @M6-UI-06 @224189M-TC-171
  Scenario Outline: Buy Plant shows "<error>" below Quantity for invalid input "<quantity>" and creates no purchase
    Given a new client "Kasun" is logged in
    And these plants exist:
      | name             | price  | quantity |
      | Three Stock Fern | 450.00 | 3        |
    And the "Buy Plant" page for "Three Stock Fern" is open
    When the client confirms a purchase of "<quantity>"
    Then the "Quantity" field shows the error "<error>"
    And "Three Stock Fern" stock is 3 and the client has 0 purchases

    Examples:
      | quantity | error                             |
      |          | Quantity is required              |
      | 2.5      | Quantity must be a whole number   |
      | 4        | Only 3 items available in stock   |

  @M6-UI-07 @224189M-TC-171 @known-bug @BUG-18
  Scenario: Buy Plant shows Quantity must be greater than 0 below Quantity for zero input and creates no purchase
    Given a new client "Kasun" is logged in
    And these plants exist:
      | name             | price  | quantity |
      | Three Stock Fern | 450.00 | 3        |
    And the "Buy Plant" page for "Three Stock Fern" is open
    When the client confirms a purchase of "0"
    Then the "Quantity" field shows the error "Quantity must be greater than 0"
    And "Three Stock Fern" stock is 3 and the client has 0 purchases

  @M6-UI-08 @224189M-TC-172
  Scenario: A purchase is rejected on the Buy Plant page when stock drops before confirmation
    Given a new client "Kasun" is logged in
    And these plants exist:
      | name            | price  | quantity |
      | Concurrent Fern | 450.00 | 3        |
    And the client enters quantity "3" on Buy Plant for "Concurrent Fern" while the admin sells 2
    When the client submits the purchase form
    Then the "Buy Plant" page is shown
    And "Only 1 items available in stock" is shown with "Concurrent Fern" stock at 1 and 0 purchases

  @M6-UI-09 @224189M-TC-173
  Scenario: Cancelling on the Buy Plant page returns the client to Plant Details
    Given a client is logged in
    And these plants exist:
      | name        | price  | quantity |
      | Cancel Fern | 500.00 | 5        |
    And the "Buy Plant" page for "Cancel Fern" is open
    When the purchase is cancelled
    Then the "Plant Details" page for "Cancel Fern" is shown

  @M6-UI-10 @224189M-TC-173
  Scenario: A guest opening Buy Plant is sent to Login and returned to Buy Plant after signing in
    Given nobody is logged in
    And these plants exist:
      | name       | price  | quantity |
      | Guest Fern | 500.00 | 5        |
    And a guest opens the "Buy Plant" page for "Guest Fern" and is redirected to Login
    When the visitor logs in as "user" with the password "User@123"
    Then the "Buy Plant" page for "Guest Fern" is shown

  @M6-UI-11 @224189M-TC-174 @known-bug @BUG-06
  Scenario: My Purchases lists only the client's own purchases newest first with no edit or cancel actions
    Given a client "m6listuser" with 4 purchases and another client "m6otheruser" with 1 purchase exist
    And the client "m6listuser" is logged in
    And the "Plant Catalog" page is open
    When the client opens My Purchases from the header
    Then My Purchases shows the client's 4 purchases newest first with dates and no edit or cancel actions

  @M6-UI-12 @224189M-TC-175 @known-bug @BUG-06
  Scenario: My Purchases displays the empty state message for a newly registered client
    Given these clients exist:
      | name        |
      | m6emptyuser |
    And the client "m6emptyuser" is logged in
    When the "My Purchases" page is opened
    Then the text "You have not made any purchases yet." should be visible

  @M6-UI-13 @224189M-TC-176
  Scenario Outline: My Purchases sorts rows by <column> in <direction> order
    Given a client "m6listuser" has 4 purchases suited for sorting checks
    And the client "m6listuser" is logged in
    And the "My Purchases" page is open
    When My Purchases is sorted by "<column>" in "<direction>" order
    Then the My Purchases rows appear in "<column>" "<direction>" order

    Examples:
      | column      | direction  |
      | Plant       | ascending  |
      | Plant       | descending |
      | Quantity    | ascending  |
      | Quantity    | descending |
      | Total Price | ascending  |
      | Total Price | descending |

  @M6-UI-14 @224189M-TC-177
  Scenario: My Purchases preserves the purchase-time unit price after an Admin price update
    Given a new client "Kasun" is logged in
    And these plants exist:
      | name              | price   | quantity |
      | Price Change Fern | 1500.00 | 10       |
    And "Kasun" bought 3 of "Price Change Fern" before its price changed to 2000.00
    When the "My Purchases" page is opened
    Then My Purchases shows a row for "Price Change Fern" with quantity "3", unit price "1,500.00" and total "4,500.00"

  @M6-UI-15 @224189M-TC-177
  Scenario: A guest opening My Purchases is sent to Login and returned to My Purchases after signing in
    Given nobody is logged in
    And a guest opens the "My Purchases" page and is redirected to Login
    When the visitor logs in as "user" with the password "User@123"
    Then the "My Purchases" page is shown

  @M6-UI-16 @224189M-TC-178
  Scenario: Admin login opens the Dashboard with highlighted navigation and all four summary cards
    Given the "Admin Login" page is open
    When the visitor logs in as "admin" with the password "Admin@123"
    Then the "Dashboard" page is shown
    And "Dashboard" is highlighted in the admin navigation menu
    And the Dashboard displays all four summary cards with formatted metrics

  @M6-UI-17 @224189M-TC-179 @known-bug @BUG-07
  Scenario: Every Dashboard card value matches the Category, Plant, Sales and User list pages
    Given the admin is logged in
    And M6 dashboard seed records exist
    When the "Dashboard" page is opened
    Then every Dashboard card value matches the Categories, Plants, Sales and Users list pages

  @M6-UI-18 @224189M-TC-180
  Scenario: A guest opening the Admin Dashboard is redirected to Admin Login
    Given nobody is logged in
    When the "Dashboard" page is opened
    Then the "Admin Login" page is shown

  @M6-UI-19 @224189M-TC-180
  Scenario: Client credentials are rejected on the Admin Login page
    Given the "Admin Login" page is open
    When the visitor logs in as "user" with the password "User@123"
    Then the message "You are not authorized to access the Admin App." is shown
    And the "Admin Login" page is shown
