@M5 @ui
Feature: User Management and Client Registration - UI
  Owner: 224193U (M5)
  Reference: SRS v2.2 sections 6.6, 6.6.4, 7.2 and 5.3

  @M5-UI-136 @224193U-TC-136
  Scenario: The Client registration form shows every required field
    Given nobody is logged in
    When the Client registration form is opened
    Then the registration form shows every required field

  @M5-UI-137 @224193U-TC-137
  Scenario: An empty registration shows required-field messages
    Given the "Register" page is open
    When the visitor submits a Client registration with:
      | Full Name        | |
      | Email            | |
      | Username         | |
      | Password         | |
      | Confirm Password | |
    Then the registration form shows the required-field errors

  @M5-UI-138 @224193U-TC-138
  Scenario: Registration rejects a Full Name shorter than two characters
    Given the "Register" page is open
    When the visitor submits a Client registration with:
      | Full Name        | A                          |
      | Email            | m5{tag}@example.com        |
      | Username         | m5short{tag}               |
      | Password         | Test@12345                 |
      | Confirm Password | Test@12345                 |
    Then the "Full Name" field shows the error "Full name must be between 2 and 50 characters"

  @M5-UI-139 @224193U-TC-139
  Scenario: Registration rejects an invalid email address
    Given the "Register" page is open
    When the visitor submits a Client registration with:
      | Full Name        | Valid User                 |
      | Email            | invalid-email              |
      | Username         | m5email{tag}               |
      | Password         | Test@12345                 |
      | Confirm Password | Test@12345                 |
    Then the "Email" field shows the error "Please enter a valid email address"

  @M5-UI-140 @224193U-TC-140
  Scenario: Registration rejects a username with invalid characters
    Given the "Register" page is open
    When the visitor submits a Client registration with:
      | Full Name        | Valid User                 |
      | Email            | m5{tag}@example.com        |
      | Username         | m5 invalid!                |
      | Password         | Test@12345                 |
      | Confirm Password | Test@12345                 |
    Then the "Username" field shows the error "Username can only contain letters, numbers and underscores"

  @M5-UI-141 @224193U-TC-141
  Scenario: Registration rejects a password without an uppercase letter
    Given the "Register" page is open
    When the visitor submits a Client registration with:
      | Full Name        | Valid User                 |
      | Email            | m5{tag}@example.com        |
      | Username         | m5weak{tag}                |
      | Password         | password123                |
      | Confirm Password | password123                |
    Then the "Password" field shows the error "Password must contain at least one uppercase letter, one lowercase letter and one number"

  @M5-UI-142 @224193U-TC-142
  Scenario: Registration rejects passwords that do not match
    Given the "Register" page is open
    When the visitor submits a Client registration with:
      | Full Name        | Valid User                 |
      | Email            | m5{tag}@example.com        |
      | Username         | m5mismatch{tag}            |
      | Password         | Test@12345                 |
      | Confirm Password | Other@12345                |
    Then the "Confirm Password" field shows the error "Passwords do not match"

  @M5-UI-143 @224193U-TC-143
  Scenario: A valid registration redirects the Client to Login
    Given the "Register" page is open
    When the visitor submits a Client registration with:
      | Full Name        | Module Five Tester         |
      | Email            | m5{tag}@example.com        |
      | Username         | m5{tag}                    |
      | Password         | Test@12345                 |
      | Confirm Password | Test@12345                 |
    Then the "Login" page is shown
    And the message "Registration successful. Please log in." is shown

  @M5-UI-143 @224193U-TC-143
  Scenario: A registered Client can sign in through Login
    Given these clients exist:
      | name   |
      | Client |
    And the "Login" page is open
    When the visitor logs in as "Client" with the password "Passw0rd1"
    Then the "Plant Catalog" page is shown

  @M5-UI-144 @224193U-TC-144
  Scenario: Registration rejects an existing username
    Given these clients exist:
      | name     |
      | Existing |
    And the "Register" page is open
    When the visitor submits a Client registration with:
      | Full Name        | Duplicate User             |
      | Email            | m5another{tag}@example.com |
      | Username         | {Existing}                 |
      | Password         | Test@12345                 |
      | Confirm Password | Test@12345                 |
    Then the "Username" field shows the error "Username is already taken"

  @M5-UI-145 @224193U-TC-145
  Scenario: The Admin user list shows Client accounts and excludes Admin accounts
    Given these clients exist:
      | name   |
      | Client |
    And the admin is logged in
    When the Admin Users page is opened
    Then the Admin user list shows Client "Client" and excludes Admin accounts

  @M5-UI-146 @224193U-TC-146
  Scenario: Admin search finds a Client by partial username
    Given these clients exist:
      | name   |
      | Client |
    And the admin is logged in
    And the "Users" page is open
    When the Admin searches users for "client"
    Then the Admin user list includes Client "Client"

  @M5-UI-146 @224193U-TC-146
  Scenario: Admin search finds a Client by email
    Given these clients exist:
      | name   |
      | Client |
    And the admin is logged in
    And the "Users" page is open
    When the Admin searches users for "{Client}@example.com"
    Then the Admin user list includes Client "Client"

  @M5-UI-147 @224193U-TC-147
  Scenario: The Active filter includes active Clients
    Given these clients exist:
      | name   |
      | Client |
    And the admin is logged in
    And the "Users" page is open
    When the Admin filters users by "ACTIVE"
    Then the Admin user list includes Client "Client"

  @M5-UI-147 @224193U-TC-147
  Scenario: The Inactive filter excludes active Clients
    Given these clients exist:
      | name   |
      | Client |
    And the admin is logged in
    And the "Users" page is open
    When the Admin filters users by "INACTIVE"
    Then the Admin user list excludes Client "Client"

  @M5-UI-148 @224193U-TC-148 @known-bug @BUG-12
  Scenario: Cancelling deactivation keeps a Client active
    Given these clients exist:
      | name   |
      | Client |
    And the admin is logged in
    And the "Users" page is open
    When the Admin cancels deactivation of Client "Client"
    Then the row for Client "Client" shows status "Active"

  @M5-UI-149 @224193U-TC-149
  Scenario: Deactivating a Client changes its status to Inactive
    Given these clients exist:
      | name   |
      | Client |
    And the admin is logged in
    And the "Users" page is open
    When the Admin deactivates Client "Client"
    Then the row for Client "Client" shows status "Inactive"

  @M5-UI-149 @224193U-TC-149
  Scenario: Activating an inactive Client changes its status to Active
    Given these clients exist:
      | name     | status   |
      | Inactive | Inactive |
    And the admin is logged in
    And the "Users" page is open
    When the Admin activates Client "Inactive"
    Then the row for Client "Inactive" shows status "Active"

  @M5-UI-150 @224193U-TC-150
  Scenario: A deactivated signed-in Client is redirected to Login
    Given these clients exist:
      | name   |
      | Client |
    And the client "Client" is logged in
    And the admin is logged in
    And the "Users" page is open
    When the Admin deactivates Client "Client" and the Client revisits the Plant Catalog
    Then the "Login" page is shown
    And the message "Your account is inactive. Please contact support." is shown

  @M5-UI-151 @known-bug @BUG-13
  Scenario: The Admin top bar spells Training correctly
    Given the admin is logged in
    When the Admin Users page is opened
    Then the text "QA Training App" should be visible
