# QA Training App – Test Automation (Group 37)

Cucumber (Gherkin) + Cypress tests for the QA Training App, IS4600 Task 3.

## 1. One-time setup

1. Install **Node.js 20 or newer** (LTS from nodejs.org). Check with `node -v`.
2. Open a terminal in the repo folder (in WebStorm: the Terminal tab) and run:

   ```
   npm install
   ```

   This installs Cypress, the Cucumber preprocessor and esbuild **into this project only** (nothing global).
   The first install also downloads the Cypress app (~500 MB), so it takes a few minutes.
3. Check Cypress works: `npx cypress verify`

## 2. Running the tests

The app must be running first (`java -jar qa-training-app.jar`, see the Deployment Guide).
Check http://localhost:8080/api/health shows `"status":"UP"`.

| What | Command |
|---|---|
| Open the Cypress window (pick a feature, watch it run) | `npm run cy:open` |
| Run everything headless | `npm test` |
| Only API scenarios | `npm run test:api` |
| Only UI scenarios | `npm run test:ui` |
| Only your module | `npx cypress run --expose tags=@M1` |
| Your module's API cases | `npx cypress run --expose "tags=@M1 and @api"` |
| One test case | `npx cypress run --expose tags=@M1-API-03` |
| App on another port | add `--config baseUrl=http://localhost:9090` |

> **Cypress 16 note:** tags are passed with `--expose`, not `--env`. With `--env` the tag is silently
> ignored and **every** scenario runs.

After a run, open **`reports/cucumber-report.html`** for the full report. Screenshots of failed UI
steps are saved in `cypress/screenshots/` and are useful as bug report evidence.

## 3. Folder structure

```
b22_it_group_37/   (repo root)
├─ cypress.config.js                       base URL, default accounts, Cucumber setup
├─ cypress/
│  ├─ e2e/                                 FEATURE FILES (the test cases)
│  │  ├─ common/health.feature             smoke check
│  │  ├─ M1-categories/                    one folder per module
│  │  │  ├─ categories-api.feature
│  │  │  └─ categories-ui.feature
│  │  └─ M2-<module>/ ...                  ← create yours like this
│  └─ support/
│     ├─ commands.js                       cy.apiLogin, cy.apiRequest, cy.visitWithSessions, cy.byTestId
│     ├─ context.js                        per-scenario state + {placeholders}
│     └─ step_definitions/
│        ├─ common/                        SHARED steps – don't edit without telling the group
│        │  ├─ api_steps.js
│        │  ├─ ui_steps.js
│        │  └─ hooks.js
│        └─ M1-categories/                 module-only steps (if the shared ones aren't enough)
```

## 4. Group conventions

- **Your files only.** Put your features in `cypress/e2e/M<n>-<module>/` and any extra steps in
  `cypress/support/step_definitions/M<n>-<module>/`.
- **Tags on every feature:** `@M<n>` plus `@api` or `@ui`.
  **Tags on every scenario:** your Task 1 test case ID (e.g. `@M1-API-03`), so a failing scenario
  can be traced back to the test case and the bug report.
- **Reuse the shared steps first.** Most API cases need no JavaScript at all. Only write a new step
  when nothing in the catalogue fits, and put it in your module folder. Two steps with the same text
  anywhere in the project break every run ("multiple matching step definitions").
- **Changing a shared step?** Ask in the group first: it affects everyone's tests.
- **Independent scenarios.** Each scenario creates its own data (use the set-up step
  `the admin has sent ...`) and uses `{rand:N}` for unique names. Never rely on data from another
  scenario or on IDs like 1 or 2.
- **Mind the name limits** from the SRS: category names 3–10 characters (`Cat{rand:4}` = 7),
  plant names 3–25, usernames 4–20 (letters, numbers, `_`).
- **Expected results come from SRS v2.2**, with the exact message text. If the app disagrees, the
  scenario should FAIL. That is a bug to report, not a test to "fix".
- **Git:** work on your own branch (e.g. `m2-plants`), commit only your folders, open a PR to `main`.

## Before you push

Git hooks (husky) are installed automatically by `npm install` (the `prepare` script).

- **On commit** it refuses staged `node_modules/`, `reports/`, `cypress/screenshots/`, `cypress/videos/`,
  `.idea/` and `cypress.env.json`, and refuses changes to shared files (`step_definitions/common/**`,
  `commands.js`, `context.js`, `cypress.config.js`, `package.json`, `package-lock.json`, `scripts/**`,
  `.husky/**`). Changed one on purpose after asking the group? Set `ALLOW_SHARED=1` for that commit
  (PowerShell: `$env:ALLOW_SHARED=1`, Git Bash: `ALLOW_SHARED=1 git commit ...`).
- **On push** it refuses pushes to `main` (push your branch and open a PR; the owner merges) and runs
  `npm run check`.
- **`npm run check`** takes about a second and needs neither the app nor Cypress. It fails on Gherkin
  syntax errors, undefined or ambiguous steps (and duplicate step definitions), a missing `@M<n>`,
  `@api`/`@ui` or `@M<n>-API|UI-<n>` ID tag, and leftover `@only` / `@focus`. Run it whenever you edit a
  feature; fix what it reports before pushing.

## Reporting a bug

1. **Search the open issues first.** The same fault in the API and the UI is **one** bug: add to the
   existing issue instead of opening a second one.
2. **Issues -> New issue -> Bug report** and fill in the form. Start the title with `[API] ...` or
   `[UI][<Page>] ...`. Priority is High/Medium/Low (how soon to fix), Severity is
   Blocker/Critical/Major/Minor (how badly it breaks the system).
3. **Bug ID = `BUG-<issue number>`** (issue #12 is BUG-12). Use it in the printed bug report.
4. **Tag the failing scenario** with `@bug-<number>` (e.g. `@M1-API-03 @bug-12`) so the test and the report
   point at each other. The failing scenario must stay failing until the bug is fixed.

## 5. Step catalogue

Placeholders work in every quoted value, URL and request body:
`{rand:4}` → 4 random letters · `{name}` → a value saved earlier with `I save ... as "name"`.
Each `{rand:N}` is a new random value, so to reuse one, save it first with `I save the text`.

### API steps
```gherkin
Given I am authenticated as "admin"          # also "client", "guest", "invalid token"
Given I am authenticated as client "{user}" with password "Pass1234"
Given the admin has sent a "POST" request to "/api/admin/categories" with body:   # set-up data, admin token
  """
  { "name": "Par{rand:4}" }
  """
When I send a "GET" request to "/api/admin/categories/{catId}"
When I send a "POST" request to "/api/admin/categories" with body:
  """
  { "name": "{catName}", "parentId": null }
  """
Then the response status should be 201
Then the response message should be "Category created successfully"
Then the response field "errors.name" should be "Category name is required"
Then the response field "data.parentId" should be null
Then the response field "data.id" should exist
Then the response field "data.stock" should not exist
Then the response field "message" should contain "not found"
Then the response list "data.content" should have 10 items
Then I save the response field "data.id" as "catId"
Given I save the text "Cat{rand:4}" as "catName"
```
Field paths use dots and indexes: `data.content.0.name`. Check Swagger for each endpoint's fields.

### UI steps
Elements are found by their **`data-testid`** (right-click → Inspect, e.g. `data-testid="category-name"`).
```gherkin
Given I am logged in to the Admin App          # fast login via API, no typing
Given I am logged in to the Client App
Given I am logged in to the Client App as "{user}" with password "Pass1234"
Given I am a guest
When I open the page "/admin/categories/add"
When I type "{catName}" into "category-name"   # "" just clears the field
When I clear "category-name"
When I click "category-save"
When I click the text "View categories"
When I select "None (main category)" from "category-parent"
When I log in through the form with username "admin" and password "Admin@123"   # login-page tests only
Then I should be on the page "/admin/categories"
Then the browser tab title should be "Categories | QA Training App Admin"
Then "page-alert" should contain "Category created successfully"
Then "list-summary" should have the text "Showing 1–10 of 23 categories"
Then "category-name-error" should contain "Category name is required"
Then "category-save" should be visible
Then "category-not-found" should not exist
Then "category-save" should be disabled
Then "category-save" should be enabled
Then "category-name" should have the value "Indoor"
Then the text "No category found" should be visible
Then the text "Low" should not be visible
```

### Need something else?
Write it in your module's step folder, using the commands in `commands.js`, for example:
```js
import { When } from "@badeball/cypress-cucumber-preprocessor";
import { ctx, interpolate } from "../../context";

// Row buttons have aria-labels like "Edit Indoor" / "Delete Indoor" instead of a data-testid.
When("I delete the category {string} from the list", (name) => {
  cy.get(`[aria-label="Delete ${interpolate(name)}"]`).click();
  cy.byTestId("confirm-ok").click();   // confirm dialog: confirm-message, confirm-ok, confirm-cancel
});
```
