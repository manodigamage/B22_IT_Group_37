/** Set-up data. The names are labels: the app gets a unique name that starts with the label. */
import { Given } from "@badeball/cypress-cucumber-preprocessor";
import { changePlant, createCategory, createClient, createPlant, createSale } from "../../test_data";

//   | name   | parent |      parent: empty for a main category.
//   | Indoor |        |
//   | Ferns  | Indoor |
Given("these categories exist:", (table) => {
  table.hashes().forEach((row) => createCategory(row));
});

//   | name | category | price | quantity |      Only name is needed. Left out: price 10, quantity 10.
//   | Fern | Ferns    | 12.50 | 5        |      category: a sub-category. It is created if it doesn't exist yet.
Given("these plants exist:", (table) => {
  table.hashes().forEach((row) => createPlant(row));
});

// For paging: creates Plant01, Plant02, Plant03, ...
Given("{int} plants exist", (count) => {
  for (let n = 1; n <= count; n += 1) createPlant({ name: `Plant${String(n).padStart(2, "0")}` });
});

// Something that changes in the meantime, e.g. after a sale or while a page is open.
Given("the price of {string} changes to {float}", (label, price) => {
  changePlant(label, { price });
});

Given("the quantity of {string} changes to {int}", (label, quantity) => {
  changePlant(label, { quantity });
});

//   | name  | status   |      status: Inactive, or left out for an active client.
//   | Kasun | Inactive |
Given("these clients exist:", (table) => {
  table.hashes().forEach((row) => createClient(row));
});

//   | plant | quantity | customer |      customer: a client from "these clients exist:".
//   | Fern  | 2        | Kasun    |      Left out: quantity 1, sold by the admin.
Given("these sales exist:", (table) => {
  table.hashes().forEach((row) => createSale(row));
});
