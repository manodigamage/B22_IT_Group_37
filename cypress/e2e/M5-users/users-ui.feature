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
      | Full Name        | A                   |
      | Email            | m5{tag}@example.com |
      | Username         | m5short{tag}        |
      | Password         | Test@12345          |
      | Confirm Password | Test@12345          |
    Then the registration field "Full Name" shows error "Full name must be between 2 and 50 characters"

  @M5-UI-139 @224193U-TC-139
  Scenario: Registration rejects an invalid email address
    Given the "Register" page is open
    When the visitor submits a Client registration with:
      | Full Name        | Valid User          |
      | Email            | invalid-email       |
      | Username         | m5email{tag}        |
      | Password         | Test@12345          |
      | Confirm Password | Test@12345          |
    Then the registration field "Email" shows error "Please enter a valid email address"

  @M5-UI-140 @224193U-TC-140
  Scenario: Registration rejects a username with invalid characters
    Given the "Register" page is open
    When the visitor submits a Client registration with:
      | Full Name        | Valid User                 |
      | Email            | m5{tag}@example.com        |
      | Username         | m5 invalid!                |
      | Password         | Test@12345                 |
      | Confirm Password | Test@12345                 |
    Then the registration field "Username" shows error "Username can only contain letters, numbers and underscores"

  @M5-UI-141 @224193U-TC-141
  Scenario: Registration rejects a password without an uppercase letter
    Given the "Register" page is open
    When the visitor submits a Client registration with:
      | Full Name        | Valid User          |
      | Email            | m5{tag}@example.com |
      | Username         | m5weak{tag}         |
      | Password         | password123         |
      | Confirm Password | password123         |
    Then the registration field "Password" shows error "Password must contain at least one uppercase letter, one lowercase letter and one number"

  @M5-UI-142 @224193U-TC-142
  Scenario: Registration rejects passwords that do not match
    Given the "Register" page is open
    When the visitor submits a Client registration with:
      | Full Name        | Valid User          |
      | Email            | m5{tag}@example.com |
      | Username         | m5mismatch{tag}     |
      | Password         | Test@12345          |
      | Confirm Password | Other@12345         |
    Then the registration field "Confirm Password" shows error "Passwords do not match"

  @M5-UI-143 @224193U-TC-143
  Scenario: A valid Client registration redirects to Login
    Given the "Register" page is open
    When the visitor submits a Client registration with:
      | Full Name        | Module Five Tester  |
      | Email            | m5{tag}@example.com |
      | Username         | m5{tag}             |
      | Password         | Test@12345          |
      | Confirm Password | Test@12345          |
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
    Then the registration field "Username" shows error "Username is already taken"
