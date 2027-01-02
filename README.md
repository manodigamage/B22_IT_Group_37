# QA Training App – Test Automation (Group 37)

Cucumber (Gherkin) + Cypress tests for the QA Training App, IS4600 Task 3. The API tests use Cypress too
(`cy.request()`), so everything runs from this one project.

- [1. Set up once](#1-set-up-once)
- [2. Run the tests](#2-run-the-tests)
- [3. How the project is built](#3-how-the-project-is-built)
- [4. Add a test case](#4-add-a-test-case)
- [5. Writing a scenario](#5-writing-a-scenario)
- [6. Names and clean-up](#6-names-and-clean-up)
- [7. Shared steps](#7-shared-steps)
- [8. Known bugs](#8-known-bugs)
- [9. Before you push](#9-before-you-push)

## 1. Set up once

1. Install **Node.js 20 or newer** (LTS from nodejs.org). Check with `node -v`.
2. In the repo folder (in WebStorm: the Terminal tab), run `npm install`. The first time it also downloads Cypress
   (~500 MB), so it takes a few minutes.
3. Check that Cypress works: `npx cypress verify`

## 2. Run the tests

The app must be running first (`java -jar qa-training-app.jar`, see the Deployment Guide).
http://localhost:8080/api/health should show `"status":"UP"`.

| What | Command |
|---|---|
| Open the Cypress window (pick a feature, watch it run) | `npm run cy:open` |
| Everything, without a window | `npm test` |
| Everything except known bugs, so every failure is a new one | `npm run test:new` |
| Only the API or only the UI scenarios | `npm run test:api` / `npm run test:ui` |
| Your module | `npx cypress run --expose tags=@M3` |
| Your module's API scenarios | `npx cypress run --expose "tags=@M3 and @api"` |
| One scenario | `npx cypress run --expose tags=@M3-API-01` |
| App on another port | add `--config baseUrl=http://localhost:9090` |

> Tags are passed with `--expose`, not `--env`. With `--env`, Cypress 16 ignores the tag and runs **everything**.

After a run, open **`reports/cucumber-report.html`**. Screenshots of failed UI steps are in `cypress/screenshots/`.

## 3. How the project is built

Four layers. Each one only talks to the layer below it, so when a page changes, you fix one file.

| Layer | Folder | What it knows |
|---|---|---|
| Feature files | `cypress/e2e/` | What the app should do, in business language |
| Step definitions | `cypress/support/step_definitions/` | Which page object or API client does it, and the check |
| Page objects, API clients | `cypress/support/pages/`, `cypress/support/api/` | Locators, clicks, waiting, addresses |
| Cypress | `commands.js` | The browser and the requests |

The same action through the layers:

```gherkin
When the admin renames the category "Indoor" to "Shade"                       # feature: what happens
```
```js
CategoryApi.update(ctx.token, id, { name, parentId }).as("lastResponse");     // step: who does it
```
```js
update: (token, id, body) => cy.apiRequest("PUT", `${PATH}/${id}`, { token, body }),   // API client: how
```

```
cypress.config.js                    app address and accounts (nowhere else)
cypress/
├─ e2e/
│  ├─ common/health.feature          is the app up?
│  ├─ examples/                      START HERE: three small features to copy from
│  └─ M3-plants/ ...                 one folder per module, you create yours
└─ support/
   ├─ api/                           one API client per part of the app, with every endpoint in Swagger
   ├─ pages/                         page objects, yours go here
   │  └─ shared/                     AppPage (any page), ListPage (any list), ConfirmDialog, and
   │                                 LoginPage: the pattern for your own pages
   ├─ step_definitions/
   │  ├─ common/                     SHARED steps
   │  ├─ examples/example_steps.js   the pattern for your own steps
   │  └─ M3-plants/ ...              steps that only your module needs
   ├─ context.js                     what one scenario remembers: token, names, ids
   ├─ test_data.js                   createPlant(...), createClient(...): quick set-up data
   ├─ cleanup.js                     deletes a scenario's data afterwards
   └─ commands.js                    cy.apiLogin, cy.apiRequest, cy.apiRequestsAtOnce, cy.byTestId, cy.pageIsReady
```

`old_steps.js` is only there for tests written before this structure. Don't use it: `npm run check` rejects its steps.

## 4. Add a test case

| Module | Folder name | API client |
|---|---|---|
| M1 Categories | `M1-categories` | `CategoryApi` |
| M2 Catalog | `M2-catalog` | `CatalogApi` |
| M3 Plants | `M3-plants` | `PlantApi` |
| M4 Sales | `M4-sales` | `SaleApi` |
| M5 Users and registration | `M5-users` | `UserApi`, `AccountApi` |
| M6 Buying, purchases, dashboard | `M6-purchases` | `PurchaseApi`, `DashboardApi` |

1. **Branch** from the latest `develop`: `test/<your index>/M3-plants`
2. **Feature file:** `cypress/e2e/M3-plants/plants-api.feature` or `plants-ui.feature`. Tag the feature with `@M3` and
   `@api` or `@ui`.
3. **Scenario:** take one Task 1 test case and write it as in section 5. Tag it with an ID and the Task 1 number, e.g.
   `@M3-API-01 @<your index>-TC-061`.
4. **Steps:** use the shared steps (section 7) where they fit. Steps of the other modules work in your feature too, so look
   in their folders before you write a new one. Is it still missing? Add it to
   `cypress/support/step_definitions/M3-plants/plants_steps.js`, as in `example_steps.js`.
5. **UI form?** Add a page object such as `cypress/support/pages/PlantFormPage.js`, as in `pages/shared/LoginPage.js`.
6. **Run it** (section 2), then `npm run check`.

Rules for the code (the check finds most of them):

- A step has no locators, addresses or `cy.request`. It calls a page object or an API client.
- A page object checks nothing. It does what a user does, or gives back what the page shows. The step does the check.
- Locators, best first: `data-testid` (`cy.byTestId("plant-save")`), then `#id`, then the visible text.
- Never `cy.wait(3000)`. Every action in a page object ends with `cy.pageIsReady()`, which waits just as long as needed.
- Two steps that do the same with other words are one step. Two steps with the same words break everybody's run.
- Changing something shared (`common/`, `pages/shared/`, `context.js`, `test_data.js` ...)? Ask the group first.

## 5. Writing a scenario

**Say what, not how.** This is a script, and it breaks when the page changes:

```gherkin
Scenario: Test delete
  Given I open "/admin/categories"
  And I type "Ferns" and click search
  When I click delete
  And I wait 2 seconds
  And I click cancel
  Then it should work
```

This is behaviour. Anyone in the group can read it, and the clicks are in the page objects:

```gherkin
Scenario: A category stays in the list when the admin cancels its deletion
  Given the admin is logged in
  And these categories exist:
    | name   | parent |
    | Indoor |        |
    | Ferns  | Indoor |
  And the "Categories" page is open with only this scenario's data
  When "Delete" is chosen for "Ferns"
  And the question is cancelled
  Then the list shows exactly:
    | Name   | Parent |
    | Indoor |        |
    | Ferns  | Indoor |
```

| Rule | In practice |
|---|---|
| One behaviour per scenario | One `Given`, one `When`, one `Then`, in that order. Continue with `And`. Two actions to test? Two scenarios. An action you need first is set-up: put it in `Given` |
| About six steps at most | More usually means two behaviours. Put set-up data in a table |
| The title says the rule | "A category with plants cannot be deleted", not "Delete category" |
| An outcome you can check | The exact message or value from the SRS, never "should be correct" |
| Prove that it was saved | After a change, end with a check that reads the data again, as in "And clients see the plant ..." in `example-api.feature` |
| Same steps, different data | One `Scenario Outline` with an `Examples` table. Pick rows that teach something, such as both sides of a limit |
| A list in, or a list to check | A data table under one step, as above |
| Independent | Each scenario creates its own data and never uses another one's, or IDs such as 1 or 2 |

## 6. Names and clean-up

**Names in set-up tables are labels.** The app gets a unique name that starts with the label, so tests never clash:
`"Indoor"` becomes something like `Indoo qzkw`. The four letters are the same for the whole scenario. You keep writing
`"Indoor"`, and the steps look up the real name. In your own steps:

| You need | Use |
|---|---|
| A name for something new | `newName("plant", label)` (`"category"`, `"plant"` or `"client"`) |
| The same name again: search, check, duplicate | `nameOf(label)` |
| An exact text: too short, too long, empty | `nameOf(text)` too: text that isn't a label stays as it is |
| The id | `idOf(label)` |

Inside a longer text, use placeholders: `{Indoor}` is the real name, `{tag}` the four letters, `{TAG}` the same letters in
capitals, `{rand:6}` six random letters. Need an exact length? End with the tag: `{rand:6}{tag}` is ten letters. Testing
that a search ignores capitals? Search for part of the names plus the tag: `"ERN {TAG}"` finds `"Fern"`.

**Clean-up is automatic**, also when a scenario fails: everything with the scenario's letters at the end of its name is
deleted. Only client accounts stay, because the app cannot delete them.

## 7. Shared steps

Copy the steps without the `#` notes: in a feature file, a comment needs its own line. The code is in
`step_definitions/common/`.

**Who is logged in** (API and UI)
```gherkin
Given the admin is logged in              # or: a client, nobody, someone with an invalid token
Given the client "Kasun" is logged in     # one from "these clients exist:"
When the visitor logs in as "Kasun" with the password "Passw0rd1"    # on a login page, only to test logging in
```

**Set-up data**
```gherkin
Given these categories exist:
  | name   | parent |
  | Indoor |        |
  | Ferns  | Indoor |
Given these plants exist:                      # only name is needed
  | name | category | price | quantity |
  | Fern | Ferns    | 12.50 | 5        |
Given 12 plants exist                          # Plant01, Plant02, ... for paging
Given these clients exist:
  | name  | status   |
  | Kasun | Inactive |
Given these sales exist:                       # without a customer, the admin sells it
  | plant | quantity | customer |
  | Fern  | 2        | Kasun    |
And the price of "Fern" changes to 20          # something that changes in the meantime
And the quantity of "Fern" changes to 0
```

**API answers.** Your `When` step stores the answer: `PlantApi.create(ctx.token, plant).as("lastResponse");`
```gherkin
Then the response status should be 201
And the response message should be "Plant created successfully"
And the response data should be:
  | name  | Fern  |
  | price | 12.50 |
And the response field "errors.name" should be "Plant name is required"
And the response field "data.parentId" should be null       # or: should exist, should not exist
And the response field "message" should contain "not found"
And the response list "data.content" should have 10 items
Then 1 request gets 200 and 3 requests get 404              # several at the same moment: cy.apiRequestsAtOnce
```

**Pages.** Page names are the ones in the SRS; the full list is in `AppPage.js`.
```gherkin
Given the "Add Plant" page is open                          # or: is opened, for When
Given the "Edit Plant" page for "Fern" is open
Given the "Plants" page is open with only this scenario's data
Then the "Plants" page is shown
Then the "Edit Plant" page for "Fern" is shown              # Fern's own page, not just any Edit Plant page
And the message "Plant created successfully" is shown
And the text "Plant not found" should be visible            # or: should not be visible
And the browser tab title should be "Plants | QA Training App Admin"
```

**Forms.** Fields go by the label the user sees. Filling in and saving a form is a step of your own.
```gherkin
Then the "Plant Name" field shows the error "Plant name is required"
And the "Price" field contains "12.50"                      # for a dropdown: the option it shows
And the "Category" dropdown offers "Ferns"                  # or: does not offer
When the form is cancelled
```

**Lists** (Categories, Plants, Sales, Users, My Purchases, Plant Catalog)
```gherkin
When the list is searched for "Fern"
When the "Category" filter is set to "Ferns"                # also "Status", "Sort by", "Sold from" ...
When the list is sorted by "Price"                          # again for descending
When page 2 of the list is opened
When the list is reset
When "Delete" is chosen for "Fern"                          # also Edit, Activate, Deactivate, Buy
Then the app asks 'Are you sure you want to delete the plant "{Fern}"?'
When the question is confirmed                              # or: is cancelled
Then the list shows exactly:                                # every row, in order, only the columns you name
  | Name | Quantity | Category         |
  | Fern | 4 Low    | {Ferns} {Indoor} |
And the list includes "Fern"                                # or: does not include
And the list summary is "Showing 1–10 of 12 plants"
```

## 8. Known bugs

The expected result comes from the SRS. If the app does something else, the scenario must **fail**: that is a bug, not a
test to "fix". Don't delete it, skip it or turn the check around. Tag it instead, with the number from our bug report:

```gherkin
@M3-API-07 @known-bug @BUG-07
Scenario: ...
```

`npm test` still runs it and shows it as failed. `npm run test:new` leaves it out, so what fails there is new.
Found a new bug? Add it to the group's bug sheet first and use the next free number.

## 9. Before you push

- Commit small steps on your own branch, and only your own module's files.
- **Bring in the others' work first**, and use their code where you wrote the same thing:

  ```
  git fetch
  git rebase origin/develop       # a conflict? fix the file, git add it, then git rebase --continue
  npm run check                   # also finds steps that two modules have both written
  git push --force-with-lease     # only ever on your own branch
  ```

- Then open a pull request to **`develop`** and ask a teammate to review it. Merge it with "Create a merge commit": a
  squash would turn all your commits into one. At the end, `develop` goes into `main` in the same way.
- `npm run check` takes a second and needs neither the app nor Cypress. It finds steps without a definition (like
  Cucumber's dry run), steps defined twice, missing tags, leftover `@only`, and most of the rules in sections 4 and 5.
- **On commit**, a hook refuses `node_modules/`, `reports/`, screenshots, `.idea/` and changes to shared files. Changed a
  shared file on purpose, after asking the group? Git Bash: `ALLOW_SHARED=1 git commit ...`, PowerShell:
  `$env:ALLOW_SHARED=1`. Merging `develop` into your branch is always fine.
- **On push**, a hook refuses pushes to `main` and runs the check. Style problems don't stop you from pushing unfinished
  work, but the pull request shows them.
