import { Given, When, Then } from "@badeball/cypress-cucumber-preprocessor";
import { PlantApi } from "../../api/PlantApi";
import { PurchaseApi } from "../../api/PurchaseApi";
import { SaleApi } from "../../api/SaleApi";
import { ctx, idOf, nameOf } from "../../context";
import { changePlant, createPlant, createSale } from "../../test_data";

function sales(query = {}) {
  return SaleApi.list(ctx.token, query).then(({ status, body }) => {
    expect(status, body.message).to.eq(200);
    return body.data;
  });
}

function saleOf(plant) {
  return sales({ search: nameOf(plant) }).then(({ content }) => {
    expect(content).to.have.length(1);
    expect(content[0].plantId).to.eq(idOf(plant));
    return content[0];
  });
}

function clientPurchase(plant, quantity) {
  cy.apiLogin("client").as("buyer").then(({ token }) => {
    PurchaseApi.create(token, { plantId: idOf(plant), quantity }).its("status").should("eq", 201);
  });
}

Given("an admin sale of {int} unit(s) of {string} from {int} at {float}", (quantity, plant, stock, price) => {
  createPlant({ name: plant, quantity: stock, price });
  createSale({ plant, quantity });
});

Given("a client purchase of {int} units of {string} with {int} units remaining", (quantity, plant, stock) => {
  createPlant({ name: plant, quantity: stock + quantity });
  clientPurchase(plant, quantity);
  changePlant(plant, { quantity: stock });
  saleOf(plant).then(({ id }) => {
    cy.get("@buyer").then(({ token }) => {
      PurchaseApi.list(token).its("body.data.content").then((rows) => {
        expect(rows.map((row) => row.id)).to.include(id);
      });
    });
  });
});

Given("an admin sale of {string} followed by a client purchase of {string}", (first, second) => {
  createPlant({ name: first, price: 10 });
  createPlant({ name: second, price: 4 });
  createSale({ plant: first, quantity: 2 });
  clientPurchase(second, 3);
});

Given("the plant {string} has been removed", (plant) => {
  createPlant({ name: plant });
  cy.then(() => PlantApi.remove(ctx.token, idOf(plant))).its("status").should("eq", 200);
});

Given("the sales count is recorded", () => {
  sales().its("totalElements").as("salesCount");
});

Then("the sales count is unchanged", () => {
  cy.get("@salesCount").then((count) => sales().its("totalElements").should("eq", count));
});

When("the admin requests plants available for sale", () => {
  PlantApi.inStock(ctx.token).as("lastResponse");
});

Then("the available plants from this scenario are:", (table) => {
  cy.get("@lastResponse").then(({ body }) => {
    const ours = body.data.filter(({ name }) => name.endsWith(ctx.tag));
    expect(ours.map(({ name, quantity }) => [name, quantity])).to.deep.eq(
      table.rows().map(([plant, stock]) => [nameOf(plant), Number(stock)])
    );
  });
});

When("the admin requests a sale of {float} unit(s) of {string}", (quantity, plant) => {
  SaleApi.create(ctx.token, { plantId: idOf(plant), quantity }).as("lastResponse");
});

When("the admin requests a sale without a plant", () => {
  SaleApi.create(ctx.token, { quantity: 1 }).as("lastResponse");
});

function checkInventory(plant, count, stock) {
  PlantApi.getById(ctx.token, idOf(plant)).then(({ status, body }) => {
    expect(status, body.message).to.eq(200);
    const quantity = body.data.quantity;
    if (stock === undefined) expect(quantity, "restored stock").to.be.at.least(0);
    else expect(quantity, "remaining stock").to.eq(stock);
  });
  sales({ search: nameOf(plant) }).its("totalElements").should("eq", count);
}

Then("{string} has {int} units left and {int} recorded sale(s)", (plant, stock, count) => {
  checkInventory(plant, count, stock);
});

Then("{string} has nonnegative stock and no remaining sales", (plant) => {
  checkInventory(plant, 0);
});

When("the sales list is requested", () => {
  SaleApi.list(ctx.token).as("lastResponse");
});

Then("the latest sales are:", (table) => {
  cy.get("@lastResponse").its("body.data").then(({ content, totalElements }) => {
    expect(content).to.have.length(Math.min(10, totalElements));
    table.rows().forEach(([plant, customer], index) => {
      expect(content[index]).to.include({
        plantName: nameOf(plant),
        customer: customer === "user" ? Cypress.expose("clientUsername") : customer,
      });
    });
    const dates = content.map(({ soldDate }) => Date.parse(soldDate));
    expect(dates).to.deep.eq([...dates].sort((a, b) => b - a));
  });
});

When("sales through {string} are requested", (soldTo) => {
  SaleApi.list(ctx.token, { soldTo }).as("lastResponse");
});

Then("the page contains the latest sale of {string} and counts all recorded sales", (plant) => {
  cy.get("@salesCount").then((count) => {
    cy.get("@lastResponse").its("body.data").then(({ content, totalElements }) => {
      expect(totalElements).to.eq(count);
      expect(content[0].plantName).to.eq(nameOf(plant));
    });
  });
});

When("sales from {string} to {string} are requested", (soldFrom, soldTo) => {
  SaleApi.list(ctx.token, { soldFrom, soldTo }).as("lastResponse");
});

Given("the following day {string} has no matching sales", (day) => {
  sales({ soldFrom: day, soldTo: day }).its("totalElements").should("eq", 0);
});

// SRS 4.9: API timestamps are UTC, but both filter boundaries use Colombo dates.
function localDay(timestamp, offset = 0) {
  const date = new Date(timestamp);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toLocaleDateString("sv-SE", { timeZone: "Asia/Colombo" });
}

function onDay(day) {
  return { search: ctx.tag, soldFrom: day, soldTo: day };
}

When("sales are requested for the local day of the latest sale", () => {
  sales({ search: ctx.tag }).its("content").as("beforeFilter").then((rows) => {
    expect(rows).to.have.length(2);
    SaleApi.list(ctx.token, onDay(localDay(rows[0].soldDate))).as("lastResponse");
  });
});

Then("only this scenario's sales on that day are returned", () => {
  cy.get("@beforeFilter").then((rows) => {
    const expected = rows.filter((row) => localDay(row.soldDate) === localDay(rows[0].soldDate));
    cy.get("@lastResponse").its("body.data.content").should("deep.equal", expected);
  });
});

Then("the adjacent days exclude those sales", () => {
  cy.get("@beforeFilter").then((rows) => {
    for (const offset of [-1, 1]) {
      const day = localDay(rows[0].soldDate, offset);
      const expected = rows.filter((row) => localDay(row.soldDate) === day);
      sales(onDay(day)).its("content").should("deep.equal", expected);
    }
  });
});

function deleteSale(plant) {
  return saleOf(plant).its("id").as("saleId").then((id) => SaleApi.remove(ctx.token, id));
}

When("the admin deletes the recorded sale of {string}", (plant) => {
  deleteSale(plant).as("lastResponse");
});

Given("the recorded sale of {string} has already been deleted", (plant) => {
  deleteSale(plant).its("status").should("eq", 200);
  sales().its("totalElements").as("salesCount");
});

When("the admin repeats the deletion of that sale", () => {
  cy.get("@saleId").then((id) => SaleApi.remove(ctx.token, id)).as("lastResponse");
});

Then("the deleted sale is absent from the client's purchases", () => {
  cy.get("@saleId").then((id) => {
    cy.get("@buyer").then(({ token }) => {
      PurchaseApi.list(token).its("body.data.content").then((rows) => {
        expect(rows.map((row) => row.id)).not.to.include(id);
      });
    });
  });
});

Then("the recorded unit price for {string} is {float}", (plant, price) => {
  saleOf(plant).its("unitPrice").should("eq", price);
});
