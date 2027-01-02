@M4 @ui
Feature: Selling plants and managing sales in the Admin App

  Background:
    Given the admin is logged in

  @M4-UI-01 @224218E-TC-106
  Scenario: Sell Plant opens a blank sale form from Sales
    Given these plants exist:
      | name |
      | Mint |
    And the "Sales" page is open
    When the admin chooses Sell Plant
    Then the "Sell Plant" page is shown
    And the "Plant" field contains "Select a plant"
    And the "Quantity" field contains ""

  @M4-UI-02 @224218E-TC-107
  Scenario: The plant choices show stock in alphabetical order and exclude empty stock
    Given these plants exist:
      | name | quantity |
      | Mint | 2        |
      | Fern | 0        |
      | Aloe | 5        |
    When the "Sell Plant" page is opened
    Then the plant choices for this scenario are:
      | choice            |
      | {Aloe} (Stock: 5) |
      | {Mint} (Stock: 2) |

  @M4-UI-03 @224218E-TC-108
  Scenario: A completed sale shows its total and reduces the available stock
    Given the sale form offers "Aloe Vera" with 5 units at 250
    And the admin prepares to sell "2" units of "Aloe Vera"
    And the sale summary reads "Unit price 250.00 × 2 = Total 500.00"
    When the sale is submitted
    Then the "Sales" page is shown
    And the message "Sale completed successfully" is shown
    And the sales list contains "Aloe Vera" with 2 units totalling "500.00" for Admin
    And the reopened sale form offers "Aloe Vera" with 3 units

  @M4-UI-04 @224218E-TC-109
  Scenario: Cancelling a prepared sale preserves stock and creates no record
    Given the sale form offers "Mint" with 6 units at 10
    And the admin prepares to sell "3" units of "Mint"
    When the form is cancelled
    Then the "Sales" page is shown
    And "Mint" has 6 units left and 0 recorded sales
    And the reopened sale form offers "Mint" with 6 units

  @M4-UI-05
  Scenario Outline: The sale form rejects <problem> without changing stock
    Given the sale form offers "<plant>" with <stock> units at 10
    And the admin prepares to sell "<quantity>" units of "<plant>"
    When the sale is submitted
    Then the "Sell Plant" page is shown
    And the "Quantity" field shows the error "<error>"
    And "<plant>" has <stock> units left and 0 recorded sales

    @224218E-TC-110
    Examples: Missing quantity
      | problem           | plant | stock | quantity | error                |
      | an empty quantity | Basil | 4     |          | Quantity is required |

    @M4-UI-06 @224218E-TC-111
    Examples: Insufficient stock
      | problem             | plant | stock | quantity | error                           |
      | one unit over stock | Thyme | 3     | 4        | Only 3 items available in stock |

  @M4-UI-07 @224218E-TC-112
  Scenario: Selling the last unit elsewhere invalidates a prepared sale
    Given the sale form offers "Rosemary" with 1 unit at 10
    And the admin prepares to sell "1" unit of "Rosemary"
    And another admin session sells the last unit of "Rosemary"
    When the sale is submitted
    Then the "Sell Plant" page is shown
    And the message "This plant is out of stock" is shown
    And "Rosemary" is absent from the refreshed plant choices
    And "Rosemary" has 0 units left and 1 recorded sale

  @M4-UI-08 @224218E-TC-113
  Scenario: Sales show customer, total and Sri Lanka sale time for both customer types
    Given an admin sale of "Aloe" followed by a client purchase of "Mint"
    When the "Sales" page is open with only this scenario's data
    Then the sales rows show their recorded local times and details:
      | Plant | Quantity | Total price | Customer |
      | Mint  | 3        | 12.00       | user     |
      | Aloe  | 2        | 20.00       | Admin    |

  @M4-UI-09 @224218E-TC-114
  Scenario: Searching for admin matches the Admin customer label
    Given an admin sale of "Basil" followed by a client purchase of "Mint"
    And the "Sales" page is open
    When the list is searched for "admin"
    Then the list includes "Basil"
    And the list does not include "Mint"
    And each visible sale matches the search "admin"

  @M4-UI-10 @224218E-TC-115
  Scenario: The customer filter starts at All and applies Client immediately
    Given an admin sale of "Aloe" followed by a client purchase of "Mint"
    And the "Sales" page is open with only this scenario's data
    And the "Customer type" field contains "All"
    And the list shows exactly:
      | Plant |
      | Mint  |
      | Aloe  |
    When the "Customer type" filter is set to "Client"
    Then only the client purchase of "Mint" is listed

  @M4-UI-11 @224218E-TC-116
  Scenario: An empty sales list explains that no sales were found
    When the admin opens an empty sales list
    Then the text "No sales found" should be visible
    And the list shows exactly:
      | Plant |

  @M4-UI-12 @224218E-TC-117
  Scenario: Total price sorts numerically with nine before one hundred
    Given an admin sale of 1 unit of "Mint" from 5 at 9
    And an admin sale of 1 unit of "Aloe" from 5 at 100
    And the "Sales" page is open with only this scenario's data
    When the list is sorted by "Total price"
    Then the list shows exactly:
      | Plant | Total price |
      | Mint  | 9.00        |
      | Aloe  | 100.00      |

  @M4-UI-13 @224218E-TC-118
  Scenario: Repricing a plant preserves the original sale price and total
    Given an admin sale of 2 units of "Sage" from 5 at 10
    And the "Sales" page is open with only this scenario's data
    And the sales list contains "Sage" with 2 units totalling "20.00" for Admin
    When the price of "Sage" changes to 15
    And the "Sales" page is open with only this scenario's data
    Then the list shows exactly:
      | Plant | Quantity | Total price |
      | Sage  | 2        | 20.00       |
    And the recorded unit price for "Sage" is 10

  @M4-UI-14 @224218E-TC-119
  Scenario: Cancelling deletion preserves the sale and the remaining stock
    Given an admin sale of 2 units of "Fern" from 6 at 10
    And the "Sales" page is open with only this scenario's data
    And "Delete" is chosen for "Fern"
    And the app asks 'Are you sure you want to delete the sale of 2 × "{Fern}" to Admin? The quantity will be returned to stock.'
    When the question is cancelled
    And the "Sales" page is open with only this scenario's data
    Then the list includes "Fern"
    And "Fern" has 4 units left and 1 recorded sale

  @M4-UI-15 @224218E-TC-120
  Scenario: Confirming deletion restores stock and keeps the unrelated sale
    Given an admin sale of 3 units of "Orchid" from 5 at 10
    And an admin sale of 1 unit of "Mint" from 3 at 10
    And the "Sales" page is open with only this scenario's data
    And "Delete" is chosen for "Orchid"
    When the question is confirmed
    Then the message "Sale deleted successfully" is shown
    And the list shows exactly:
      | Plant |
      | Mint  |
    And the reopened sale form offers "Orchid" with 5 units

  @M4-UI-16 @known-bug @BUG-10
  Scenario: A saved Sales link with an oversized page falls back to ten rows
    Given an admin sale of 1 unit of "Mint" from 5 at 10
    And the Sales link with page size 10 loads 10 rows per page
    When the Sales link with page size 101 is opened
    Then Sales requests 10 rows per page
    And the list includes "Mint"
