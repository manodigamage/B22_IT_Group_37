/** Steps for every list page: Categories, Plants, Sales, Users, My Purchases and the Plant Catalog (SRS 2.4). */
import { Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { nameOf } from "../../context";
import { ListPage } from "../../pages/shared/ListPage";

// ---------------------------------------------------------------- using the list

When("the list is searched for {string}", (text) => {
  ListPage.search(nameOf(text));
});

// When the "Status" filter is set to "Inactive"
When("the {string} filter is set to {string}", (filter, value) => {
  ListPage.filter(filter, nameOf(value));
});

When("the list is reset", () => {
  ListPage.reset();
});

// A second time sorts the other way round.
When("the list is sorted by {string}", (column) => {
  ListPage.sortBy(column);
});

When("page {int} of the list is opened", (number) => {
  ListPage.goToPage(number);
});

// When "Delete" is chosen for "Fern"  ·  also "Edit", "Activate", "Deactivate" and "Buy"
When("{string} is chosen for {string}", (action, label) => {
  ListPage.choose(action, nameOf(label));
});

// ---------------------------------------------------------------- what the list shows

const asText = (rows) => rows.map((cells) => cells.join(" | ")).join("\n");

// Every row, in this order. Use only the columns you want to check, with the headers the user sees.
//   | Name | Quantity | Category         |
//   | Fern | 4 Low    | {Ferns} {Indoor} |
Then("the list shows exactly:", (table) => {
  const [columns, ...expected] = table.raw();
  ListPage.list().should(($list) => {
    const shown = ListPage.rows($list).map((row) => columns.map((column) => row[column] ?? `(no column "${column}")`));
    expect(asText(shown), "rows in the list").to.eq(asText(expected.map((cells) => cells.map((cell) => nameOf(cell)))));
  });
});

Then("the list includes {string}", (label) => {
  ListPage.list().should(($list) => {
    const names = ListPage.names($list);
    expect(names, `the list (${names.join(", ")})`).to.include(nameOf(label));
  });
});

Then("the list does not include {string}", (label) => {
  ListPage.list().should(($list) => {
    const names = ListPage.names($list);
    expect(names, `the list (${names.join(", ")})`).to.not.include(nameOf(label));
  });
});

// Then the list summary is "Showing 1–10 of 11 plants"
Then("the list summary is {string}", (summary) => {
  ListPage.summary().should("have.text", summary);
});
