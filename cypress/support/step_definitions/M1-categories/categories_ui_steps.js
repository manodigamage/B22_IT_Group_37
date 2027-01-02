/** Steps for the M1 scenarios in the Admin App. */
import { Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { nameOf, newName } from "../../context";
import { CategoryFormPage } from "../../pages/CategoryFormPage";
import { CategoryListPage } from "../../pages/CategoryListPage";
import { DashboardPage } from "../../pages/DashboardPage";
import { ListPage } from "../../pages/shared/ListPage";
import { createCategory } from "../../test_data";

// For paging: creates Cat01, Cat02, Cat03, ...
Given("{int} more categories exist", (count) => {
  for (let n = 1; n <= count; n += 1) createCategory({ name: `Cat${String(n).padStart(2, "0")}` });
});

// ---------------------------------------------------------------- the form

Given('the "Add Category" page is opened from the list', () => {
  CategoryListPage.open();
  CategoryListPage.goToAddCategory();
});

Given("the name {string} is filled in", (label) => {
  CategoryFormPage.fillIn({ name: newName("category", label) });
});

When("the admin saves the form with the name {string}", (label) => {
  CategoryFormPage.save({ name: newName("category", label) });
});

When("the admin saves the form with the name {string} in capitals", (label) => {
  CategoryFormPage.save({ name: nameOf(label).toUpperCase() });
});

When("the admin saves the form with the exact name {string}", (name) => {
  CategoryFormPage.save({ name: nameOf(name) });
});

When("the admin saves the form with the parent {string}", (parent) => {
  CategoryFormPage.save({ parent: nameOf(parent) });
});

// ---------------------------------------------------------------- what the list shows
// These open the list and search for the category, so it is found on whatever page it would be.

function expectInList(label, parent) {
  CategoryListPage.find(nameOf(label)).should(($list) => {
    const row = ListPage.rows($list).find(({ Name }) => Name === nameOf(label));
    expect(row, `"${nameOf(label)}" in the list`).to.not.eq(undefined);
    expect(row.Parent, `its parent`).to.eq(parent);
  });
}

Then("the category list shows {string} as a main category", (label) => {
  expectInList(label, "");
});

Then("the category list shows {string} under {string}", (label, parent) => {
  expectInList(label, nameOf(parent));
});

Then("the category list does not show {string}", (label) => {
  CategoryListPage.find(nameOf(label)).should(($list) => {
    expect(ListPage.names($list), "categories in the list").to.not.include(nameOf(label));
  });
});

// ---------------------------------------------------------------- the Dashboard (BUG-03)

When("the admin follows the link {string} on the Dashboard", (link) => {
  DashboardPage.followLink(link);
});
