/** Opening pages, and what every page can show. The page names are listed in pages/shared/AppPage.js. */
import { Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { ctx, interpolate, nameOf } from "../../context";
import { AppPage } from "../../pages/shared/AppPage";
import { ConfirmDialog } from "../../pages/shared/ConfirmDialog";

// ---------------------------------------------------------------- opening a page

// Given the "Add Plant" page is open  ·  When the "My Purchases" page is opened
Given("the {string} page is open(ed)", (page) => {
  AppPage.open(page);
});

// Given the "Edit Plant" page for "Fern" is open  ·  When the "Edit Plant" page for "999999" is opened
Given("the {string} page for {string} is open(ed)", (page, label) => {
  AppPage.open(page, { label });
});

// A list page that shows only what this scenario created, so other data can't get in the way.
Given("the {string} page is open with only this scenario's data", (page) => {
  AppPage.open(page, { search: ctx.tag });
});

// ---------------------------------------------------------------- what the page shows

Then("the {string} page is shown", (page) => {
  AppPage.address().should("match", AppPage.addressPattern(page));
});

// Then the "Buy Plant" page for "Fern" is shown: Fern's own page, not just any Buy Plant page.
Then("the {string} page for {string} is shown", (page, label) => {
  AppPage.address().should("eq", AppPage.addressFor(page, label));
});

Then("the message {string} is shown", (message) => {
  AppPage.message().should("have.text", interpolate(message));
});

Then("the text {string} should be visible", (text) => {
  AppPage.text(interpolate(text)).should("be.visible");
});

// The text may still be in a hidden part of the page.
Then("the text {string} should not be visible", (text) => {
  const unwanted = interpolate(text);
  AppPage.body().should(($body) => {
    expect(AppPage.visibleTextOf($body).includes(unwanted), `"${unwanted}" is visible on the page`).to.eq(false);
  });
});

Then("the browser tab title should be {string}", (title) => {
  AppPage.tabTitle().should("eq", interpolate(title));
});

// ---------------------------------------------------------------- forms
// The field name is the label the user sees, e.g. "Category Name".

Then("the {string} field shows the error {string}", (field, error) => {
  AppPage.fieldError(field).should("be.visible").and("have.text", error);
});

// For a dropdown, this is the option it shows.
Then("the {string} field contains {string}", (field, value) => {
  AppPage.field(field).should(($field) => {
    expect(AppPage.valueOf($field), field).to.eq(nameOf(value));
  });
});

Then("the {string} dropdown offers {string}", (field, option) => {
  AppPage.field(field).should(($dropdown) => {
    const options = AppPage.optionsOf($dropdown);
    expect(options, `${field} (${options.join(", ")})`).to.include(nameOf(option));
  });
});

Then("the {string} dropdown does not offer {string}", (field, option) => {
  AppPage.field(field).should(($dropdown) => {
    const options = AppPage.optionsOf($dropdown);
    expect(options, `${field} (${options.join(", ")})`).to.not.include(nameOf(option));
  });
});

// Leaves an Add, Edit, Sell or Buy form without saving.
When("the form is cancelled", () => {
  AppPage.cancelForm();
});

// ---------------------------------------------------------------- the question before a delete or deactivate

// Then the app asks 'Are you sure you want to delete the category "{Ferns}"?'
Then("the app asks {string}", (question) => {
  ConfirmDialog.question().should("have.text", interpolate(question));
});

When("the question is confirmed", () => {
  ConfirmDialog.confirm();
});

When("the question is cancelled", () => {
  ConfirmDialog.cancel();
});
