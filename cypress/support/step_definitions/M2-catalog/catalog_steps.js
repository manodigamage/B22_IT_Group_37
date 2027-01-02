import { Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { CatalogApi } from "../../api/CatalogApi";
import { CategoryApi } from "../../api/CategoryApi";
import { UserApi } from "../../api/UserApi";
import { ctx, idOf, interpolate, nameOf } from "../../context";
import { asAdmin } from "../../test_data";
import { CatalogPage } from "../../pages/CatalogPage";
import { AppPage } from "../../pages/shared/AppPage";

function dataOf(response) {
  return response.body.data;
}

function recordsIn(response) {
  const data = dataOf(response);
  if (Array.isArray(data)) return data;
  for (const key of ["content", "categories", "mainCategories", "subCategories", "plants"]) {
    if (Array.isArray(data && data[key])) return data[key];
  }
  throw new Error("The API response did not contain a supported list of records.");
}

function namedObjects(value, output = []) {
  if (Array.isArray(value)) {
    value.forEach((item) => namedObjects(item, output));
  } else if (value && typeof value === "object") {
    if (typeof value.name === "string") output.push(value);
    Object.values(value).forEach((item) => namedObjects(item, output));
  }
  return output;
}

function exactTestNames(response, labels) {
  const actual = recordsIn(response)
    .map((record) => record.name)
    .filter((name) => typeof name === "string" && name.endsWith(ctx.tag))
    .sort();
  const expected = labels.map(nameOf).sort();
  expect(actual, "scenario-owned results").to.deep.eq(expected);
}

function fieldValue(value, candidates) {
  const keys = new Set(candidates.map((key) => key.toLowerCase()));
  const visit = (item) => {
    if (Array.isArray(item)) {
      for (const child of item) {
        const found = visit(child);
        if (found.found) return found;
      }
    } else if (item && typeof item === "object") {
      for (const [key, child] of Object.entries(item)) {
        if (keys.has(key.toLowerCase())) return { found: true, value: child };
      }
      for (const child of Object.values(item)) {
        const found = visit(child);
        if (found.found) return found;
      }
    }
    return { found: false };
  };
  return visit(value);
}

function categoryPaths(value, ancestors = [], output = []) {
  if (Array.isArray(value)) {
    value.forEach((item) => categoryPaths(item, ancestors, output));
  } else if (value && typeof value === "object") {
    const name = typeof value.name === "string" ? value.name : null;
    const parentName =
      value.parentName ||
      value.parentCategoryName ||
      (value.parent && value.parent.name) ||
      null;
    const path = name ? (parentName ? [parentName, name] : [...ancestors, name]) : ancestors;

    if (name) {
      output.push({
        name,
        path,
        parentId: value.parentId !== undefined ? value.parentId : value.parent && value.parent.id,
      });
    }

    for (const [key, child] of Object.entries(value)) {
      if (key.toLowerCase() === "parent") continue;
      if (child && typeof child === "object") {
        const isChildren = ["children", "subcategories", "categories"].includes(key.toLowerCase());
        categoryPaths(child, isChildren && name ? path : ancestors, output);
      }
    }
  }
  return output;
}

function hasParent(value, childLabel, parentLabel) {
  const child = nameOf(childLabel);
  const parent = nameOf(parentLabel);
  const parentId = idOf(parentLabel);
  const relation = categoryPaths(value).find((entry) => entry.name === child);

  expect(relation, `category "${child}" is present`).to.exist;
  const parentIdMatches = relation.parentId !== null && relation.parentId !== undefined
    ? String(relation.parentId) === String(parentId)
    : false;
  expect(
    relation.path.includes(parent) || parentIdMatches,
    `category "${child}" belongs under "${parent}"`
  ).to.eq(true);
}

function mainCategory(value, label) {
  const expected = nameOf(label);
  const record = categoryPaths(value).find((entry) => entry.name === expected);
  expect(record, `main category "${expected}" is present`).to.exist;
  expect(record.path.length === 1 || record.parentId === null, `"${expected}" is a main category`).to.eq(true);
}

function expectField(value, keys, expected, message) {
  const found = fieldValue(value, keys);
  expect(found.found, `${message} field exists (one of ${keys.join(", ")})`).to.eq(true);
  expect(found.value, message).to.eq(expected);
}

function requestCategoryList(apiCall, alias) {
  return apiCall().as(alias);
}

When("the public catalog is requested", () => {
  CatalogApi.list({}).as("lastResponse");
});

When("the public catalog is searched for {string}", (text) => {
  CatalogApi.list({ search: interpolate(text) }).as("lastResponse");
});

When("the public catalog is searched with 9000 repeated letters", () => {
  CatalogApi.list({ search: "a".repeat(9000) }).as("lastResponse");
});

When("the public catalog is filtered by the category {string}", (label) => {
  CatalogApi.list({ categoryId: idOf(label) }).as("lastResponse");
});

When("the public catalog page {int} is requested", (page) => {
  CatalogApi.list({ page, size: 12 }).as("lastResponse");
});

When("the public catalog is requested with page size {int}", (size) => {
  CatalogApi.list({ size }).as("lastResponse");
});

When("the Admin main-category list excludes {string}", (label) => {
  CategoryApi.mainCategories(ctx.token, { excludeId: idOf(label) }).as("lastResponse");
});

When("the Admin main-category list is requested", () => {
  CategoryApi.mainCategories(ctx.token, {}).as("lastResponse");
});

When("the Admin sub-category list is requested", () => {
  CategoryApi.subCategories(ctx.token).as("lastResponse");
});

When("the public details for {string} are requested", (label) => {
  CatalogApi.getById(idOf(label)).as("lastResponse");
});

When("public details for plant {string} are requested", (id) => {
  CatalogApi.getById(id).as("lastResponse");
});

When("the public category hierarchy is requested", () => {
  CatalogApi.categories().as("lastResponse");
});

Then("the catalog results are exactly {string}", (first) => {
  cy.get("@lastResponse").then((response) => exactTestNames(response, [first]));
});

Then("the catalog results are exactly {string} and {string}", (first, second) => {
  cy.get("@lastResponse").then((response) => exactTestNames(response, [first, second]));
});

Then("the Admin main-category results include {string} and {string} but not {string}", (first, second, omitted) => {
  cy.get("@lastResponse").then((response) => {
    const names = recordsIn(response)
      .map((record) => record.name)
      .filter((name) => typeof name === "string" && name.endsWith(ctx.tag));
    expect(names.sort(), "scenario-owned main categories").to.deep.eq([nameOf(first), nameOf(second)].sort());
    expect(names, "excluded category").to.not.include(nameOf(omitted));
  });
});

Then("the Admin main-category results are {string}, {string}, and {string} only", (first, second, third) => {
  cy.get("@lastResponse").then((response) => {
    const names = recordsIn(response)
      .map((record) => record.name)
      .filter((name) => typeof name === "string" && name.endsWith(ctx.tag));
    expect(names.sort(), "scenario-owned main categories").to.deep.eq(
      [nameOf(first), nameOf(second), nameOf(third)].sort()
    );
  });
});

Then(
  "the plant details show the path {string}, price {float}, stock label {string}, {int} available and buying enabled",
  (categoryPath, price, stockLabel, quantity) => {
    cy.get("@lastResponse").then((response) => {
      const record = dataOf(response);
      const expectedPath = categoryPath.split(" > ").map(nameOf).join(" > ");
      expectField(record, ["categoryPath"], expectedPath, "category path");
      expectField(record, ["price"], price, "plant price");
      expectField(record, ["stockLabel"], stockLabel, "stock label");
      expectField(record, ["availableQuantity"], quantity, "available quantity");
      expectField(record, ["canBuy"], true, "buy enabled");
    });
  }
);

Then(
  "the plant details show {string}, no available quantity and buying disabled",
  (stockLabel) => {
    cy.get("@lastResponse").then((response) => {
      const record = dataOf(response);
      expectField(record, ["stockLabel"], stockLabel, "stock label");
      expectField(record, ["availableQuantity"], null, "available quantity");
      expectField(record, ["canBuy"], false, "buy enabled");
    });
  }
);

Then(
  "the public category hierarchy contains {string}, {string}, and {string} as main categories",
  (first, second, third) => {
    cy.get("@lastResponse").then((response) => {
      [first, second, third].forEach((label) => mainCategory(dataOf(response), label));
    });
  }
);

Then(
  "the category results place {string} and {string} under {string} and {string} under {string}",
  (firstChild, secondChild, firstParent, thirdChild, secondParent) => {
    cy.get("@lastResponse").then((response) => {
      hasParent(dataOf(response), firstChild, firstParent);
      hasParent(dataOf(response), secondChild, firstParent);
      hasParent(dataOf(response), thirdChild, secondParent);
    });
  }
);

Then('{string} has no sub-categories', (label) => {
  cy.get("@lastResponse").then((response) => {
    const category = namedObjects(dataOf(response)).find((item) => item.name === nameOf(label));
    expect(category, `main category "${nameOf(label)}" is present`).to.exist;
    expect(category.subCategories, "sub-categories").to.be.an("array").that.is.empty;
  });
});

When("the admin deactivates Client {string}", (label) => {
  asAdmin((token) => UserApi.deactivate(token, idOf(label))).then((response) => {
    expect(response.status, "Client deactivation during set-up").to.eq(200);
  });
});

When("the deactivated Client requests the Admin category lists", () => {
  requestCategoryList(() => CategoryApi.mainCategories(ctx.token, {}), "inactiveMainCategories");
  CategoryApi.subCategories(ctx.token).as("inactiveSubCategories");
});

Then("both Admin category-list requests are rejected because the Client is inactive", () => {
  const message = "Your account is inactive. Please contact support.";
  cy.get("@inactiveMainCategories").then((response) => {
    expect(response.status, "main-category response status").to.eq(401);
    expect(response.body.message, "main-category response message").to.eq(message);
  });
  cy.get("@inactiveSubCategories").then((response) => {
    expect(response.status, "sub-category response status").to.eq(401);
    expect(response.body.message, "sub-category response message").to.eq(message);
  });
});

When("the Client App is opened", () => {
  CatalogPage.openClientHome();
});

When("the catalog category choices are inspected", () => {
  CatalogPage.inspectCategoryChoices().as("catalogCategoryChoices");
});

Then(
  "the catalog category choices include {string}, {string}, {string}, {string}, and {string}",
  (firstMain, secondMain, firstChild, secondChild, thirdChild) => {
    cy.get("@catalogCategoryChoices").then((options) => {
      const optionText = options.join("\n").toLowerCase();
      [firstMain, secondMain, firstChild, secondChild, thirdChild].forEach((label) => {
        expect(optionText, `category choice "${nameOf(label)}" is available`)
          .to.include(nameOf(label).toLowerCase());
      });
    });
  }
);

When("the catalog is sorted by price from lowest to highest", () => {
  CatalogPage.sortByPriceAscending();
});

When("the catalog is filtered by the main category {string}", (label) => {
  CatalogPage.filterMainCategory(label);
});

When("the catalog card for {string} is inspected", (label) => {
  CatalogPage.stockBadge(label).as("catalogStockBadge");
  CatalogPage.buyButton(label).as("catalogBuyButton");
});

Then("{string} is marked out of stock and its Buy button is disabled", (label) => {
  cy.get("@catalogStockBadge")
    .should("have.text", "Out of Stock")
    .and("have.css", "background-color", "rgb(220, 53, 69)");
  cy.get("@catalogBuyButton").should("be.disabled");
});

When("the stock badge for {string} is inspected", (label) => {
  CatalogPage.stockBadge(label).as("catalogStockBadge");
});

Then("{string} shows the orange stock badge {string}", (label, text) => {
  cy.get("@catalogStockBadge")
    .should("have.text", text)
    .and("have.css", "background-color", "rgb(253, 126, 20)");
});

Then("{string} shows the green stock badge {string}", (label, text) => {
  cy.get("@catalogStockBadge")
    .should("have.text", text)
    .and("have.css", "background-color", "rgb(25, 135, 84)");
});

When("the guest signs in after choosing Buy for {string}", (label) => {
  CatalogPage.signInAfterBuying(label);
});

Then("the Buy Plant page for {string} is shown", (label) => {
  CatalogPage.currentAddress().should("eq", CatalogPage.buyPlantAddress(label));
});

When("the price for {string} is inspected", (label) => {
  CatalogPage.price(label).as("catalogPrice");
});

Then("the catalog price for {string} displays {string}", (_label, price) => {
  cy.get("@catalogPrice").should(($price) => {
    expect($price.text()).to.match(new RegExp(`(^|[^\\d])${price.replace(".", "\\.")}([^\\d]|$)`));
  });
});

When("the plant details for {string} are opened from the catalog", (label) => {
  CatalogPage.openDetails(label);
});

Then("the Plant Details page for {string} is shown", (label) => {
  CatalogPage.currentAddress().should("eq", CatalogPage.plantDetailsAddress(label));
});

Given("the Plant Details page for {string} is open", (label) => {
  CatalogPage.openPlantDetails(label);
});

When("Back to Catalog is chosen", () => {
  CatalogPage.returnToCatalog();
});
