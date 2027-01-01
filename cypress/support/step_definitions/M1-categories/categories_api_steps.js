/** Steps for the M1 scenarios that use the API. */
import { Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { CategoryApi } from "../../api/CategoryApi";
import { PlantApi } from "../../api/PlantApi";
import { ctx, idOf, nameOf, newName } from "../../context";
import { asAdmin } from "../../test_data";

// ---------------------------------------------------------------- adding

/** A new label gets a new name. A label that is already used means the same name again, to test duplicates. */
const nameFor = (label) => ctx.names[label] || newName("category", label);

/** parent: left out for a main category. */
function add(name, parent) {
  CategoryApi.create(ctx.token, { name, parentId: parent ? idOf(parent) : null }).as("lastResponse");
}

When("the admin/client/visitor adds the main category {string}", (label) => {
  add(nameFor(label));
});

When("the admin adds the main category {string} in capitals", (label) => {
  add(nameFor(label).toUpperCase());
});

When("the admin adds the category {string} under {string}", (label, parent) => {
  add(nameFor(label), parent);
});

When("the admin adds a category with the exact name {string}", (name) => {
  add(nameOf(name));
});

When("the admin adds a category with the exact name {string} under {string}", (name, parent) => {
  add(nameOf(name), parent);
});

When("{int} requests add the main category {string} at the same moment", (count, label) => {
  CategoryApi.createAtOnce(count, ctx.token, { name: nameFor(label), parentId: null }).as("responses");
});

// ---------------------------------------------------------------- finding, moving, deleting

When("the category {string} is requested", (label) => {
  CategoryApi.getById(ctx.token, idOf(label)).as("lastResponse");
});

When("the categories are searched for {string}", (text) => {
  CategoryApi.list(ctx.token, { search: nameOf(text), size: 100 }).as("lastResponse");
});

When("the admin moves the category {string} under {string}", (label, parent) => {
  CategoryApi.update(ctx.token, idOf(label), { name: nameOf(label), parentId: idOf(parent) }).as("lastResponse");
});

When("the admin deletes the category {string}", (label) => {
  CategoryApi.remove(ctx.token, idOf(label)).as("lastResponse");
});

Then("the categories found are {string} and {string}", (first, second) => {
  cy.get("@lastResponse").then((res) => {
    const names = res.body.data.content.map((category) => category.name);
    expect(names.join(", "), "categories found").to.eq(`${nameOf(first)}, ${nameOf(second)}`);
  });
});

// ---------------------------------------------------------------- what was really saved
// These ask the API again, as the admin, because an answer alone does not prove that something was saved.

/** Runs check(category) on the category as it is saved now. */
function withSaved(label, check) {
  asAdmin((token) => CategoryApi.getById(token, idOf(label))).then((res) => {
    expect(res.status, `status when asking for "${label}" again`).to.eq(200);
    expect(res.body.data.name, "saved name").to.eq(nameOf(label));
    check(res.body.data);
  });
}

Then("the category {string} is (still )a main category", (label) => {
  withSaved(label, ({ parentName }) => expect(parentName, `parent of "${label}"`).to.eq(null));
});

Then("the category {string} is (still )under {string}", (label, parent) => {
  withSaved(label, ({ parentName }) => expect(parentName, `parent of "${label}"`).to.eq(nameOf(parent)));
});

Then("the category {string} no longer exists", (label) => {
  asAdmin((token) => CategoryApi.getById(token, idOf(label))).then((res) => {
    expect(res.status, `status when asking for "${label}" again`).to.eq(404);
    expect(res.body.message, "its message").to.eq("Category not found");
  });
});

/** Counts the categories with this name, in any letter case. */
function expectCategoriesCalled(name, count) {
  asAdmin((token) => CategoryApi.list(token, { search: name, size: 100 })).then((res) => {
    const names = res.body.data.content.map((category) => category.name.toLowerCase());
    expect(names.filter((found) => found === name.toLowerCase()).length, `categories called "${name}"`).to.eq(count);
  });
}

Then("no category is called {string}", (label) => {
  expectCategoriesCalled(nameOf(label), 0);
});

Then("only one category is called {string}", (label) => {
  expectCategoriesCalled(nameOf(label), 1);
});

// ---------------------------------------------------------------- plant prices (BUG-02)

When("the admin lowers the price of {string} to {float}", (label, price) => {
  PlantApi.getById(ctx.token, idOf(label))
    .then((res) => {
      const { name, categoryId, quantity } = res.body.data;
      return PlantApi.update(ctx.token, idOf(label), { name, categoryId, price, quantity });
    })
    .as("lastResponse");
});

Then("the plant {string} still costs {float}", (label, price) => {
  asAdmin((token) => PlantApi.getById(token, idOf(label))).then((res) => {
    expect(res.body.data.price, `saved price of "${label}"`).to.eq(price);
  });
});
