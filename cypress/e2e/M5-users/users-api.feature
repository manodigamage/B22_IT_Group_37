@M5 @api
Feature: User Management and Client Registration - API
  Owner: 224193U (M5)
  Reference: SRS v2.2 sections 4.2, 5.3, 6.6 and 7.2

  @M5-API-121 @224193U-TC-121 @known-bug @BUG-11
  Scenario: A Client registered through the public API can sign in
    Given the public API has registered a new Client
    When the Client signs in with the registered credentials
    Then the response status should be 200
    And the response message should be "Login successful"
    And the response field "data.token" should exist

  @M5-API-122 @224193U-TC-122
  Scenario: Registration rejects a missing Full Name
    Given nobody is logged in
    When a Client registration is submitted with:
      | username        | m5missing{tag}         |
      | email           | m5missing{tag}@example.com |
      | password        | Test@12345              |
      | confirmPassword | Test@12345              |
    Then the response status should be 400
    And the response message should be "Validation failed"
    And the response field "errors.fullName" should be "Full name is required"

  @M5-API-123 @224193U-TC-123
  Scenario: Registration rejects a Full Name shorter than two characters
    Given nobody is logged in
    When a Client registration is submitted with:
      | fullName        | A                       |
      | username        | m5short{tag}             |
      | email           | m5short{tag}@example.com |
      | password        | Test@12345               |
      | confirmPassword | Test@12345               |
    Then the response status should be 400
    And the response message should be "Validation failed"
    And the response field "errors.fullName" should be "Full name must be between 2 and 50 characters"

  @M5-API-124 @224193U-TC-124
  Scenario: Registration rejects an invalid email address
    Given nobody is logged in
    When a Client registration is submitted with:
      | fullName        | Invalid Email User |
      | username        | m5email{tag}       |
      | email           | invalid-email      |
      | password        | Test@12345         |
      | confirmPassword | Test@12345         |
    Then the response status should be 400
    And the response message should be "Validation failed"
    And the response field "errors.email" should be "Please enter a valid email address"

  @M5-API-125 @224193U-TC-125
  Scenario: Registration rejects a username with spaces and special characters
    Given nobody is logged in
    When a Client registration is submitted with:
      | fullName        | Invalid Username User       |
      | username        | m5 invalid!                 |
      | email           | m5invalid{tag}@example.com  |
      | password        | Test@12345                  |
      | confirmPassword | Test@12345                  |
    Then the response status should be 400
    And the response message should be "Validation failed"
    And the response field "errors.username" should be "Username can only contain letters, numbers and underscores"

  @M5-API-126 @224193U-TC-126
  Scenario: Registration rejects a password without an uppercase letter
    Given nobody is logged in
    When a Client registration is submitted with:
      | fullName        | Weak Password User |
      | username        | m5weak{tag}        |
      | email           | m5weak{tag}@example.com |
      | password        | password123        |
      | confirmPassword | password123        |
    Then the response status should be 400
    And the response message should be "Validation failed"
    And the response field "errors.password" should be "Password must contain at least one uppercase letter, one lowercase letter and one number"

  @M5-API-127 @224193U-TC-127
  Scenario: Registration rejects a case-insensitive duplicate username
    Given these clients exist:
      | name      |
      | Duplicate |
    And nobody is logged in
    When a Client registration is submitted with:
      | fullName        | Duplicate Username User             |
      | username        | {Duplicate}                         |
      | email           | m5another{tag}@example.com          |
      | password        | Test@12345                          |
      | confirmPassword | Test@12345                          |
    Then the response status should be 409
    And the response message should be "Validation failed"
    And the response field "errors.username" should be "Username is already taken"

  @M5-API-128 @224193U-TC-128
  Scenario: Registration rejects a case-insensitive duplicate email
    Given these clients exist:
      | name      |
      | Duplicate |
    And nobody is logged in
    When a Client registration is submitted with:
      | fullName        | Duplicate Email User             |
      | username        | m5email{tag}                     |
      | email           | {Duplicate}@example.com          |
      | password        | Test@12345                       |
      | confirmPassword | Test@12345                       |
    Then the response status should be 409
    And the response message should be "Validation failed"
    And the response field "errors.email" should be "Email is already registered"

  @M5-API-129 @224193U-TC-129
  Scenario: Public registration assigns the Client role when Admin is requested
    Given nobody is logged in
    When a Client registration is submitted with:
      | fullName        | Role Assignment Test       |
      | username        | m5role{tag}                |
      | email           | m5role{tag}@example.com    |
      | password        | Test@12345                 |
      | confirmPassword | Test@12345                 |
      | role            | ADMIN                      |
    Then the response status should be 201
    And the response field "data.role" should be "CLIENT"
    And the response field "data.status" should be "ACTIVE"

  @M5-API-130 @224193U-TC-130
  Scenario: An Admin can retrieve a registered Client user
    Given these clients exist:
      | name   |
      | Client |
    And the admin is logged in
    When the admin searches users for "Client"
    Then the response status should be 200
    And the response message should be "Users retrieved successfully"
    And the response identifies "Client" as the only matching user

  @M5-API-131 @224193U-TC-131
  Scenario: A Client cannot retrieve the Admin user list
    Given a client is logged in
    When the user list is requested
    Then the response status should be 403
    And the response message should be "You do not have permission to access this resource"

  @M5-API-132 @224193U-TC-132
  Scenario: Admin user search is partial and case-insensitive
    Given these clients exist:
      | name   |
      | Client |
    And the admin is logged in
    When the admin searches users for an upper-case partial of "Client"
    Then the response status should be 200
    And the response identifies "Client" as the only matching user

  @M5-API-133 @224193U-TC-133
  Scenario: Deactivating a Client invalidates its existing token
    Given a Client with an active session exists
    And the Admin deactivates that Client
    When the Client checks their profile with the saved access token
    Then the response status should be 401
    And the response message should be "Your account is inactive. Please contact support."

  @M5-API-134 @224193U-TC-134
  Scenario: Admin cannot deactivate a Client who is already inactive
    Given these clients exist:
      | name     | status   |
      | Inactive | Inactive |
    And the admin is logged in
    When the admin deactivates Client "Inactive"
    Then the response status should be 409
    And the response message should be "User is already inactive"

  @M5-API-135 @224193U-TC-135
  Scenario: Admin can reactivate an inactive Client
    Given these clients exist:
      | name     | status   |
      | Inactive | Inactive |
    And the admin is logged in
    When the admin activates Client "Inactive"
    Then the response status should be 200
    And the response message should be "User activated successfully."
    And the response field "data.status" should be "ACTIVE"
