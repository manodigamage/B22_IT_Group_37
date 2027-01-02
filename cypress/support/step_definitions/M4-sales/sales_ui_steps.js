import { Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { SaleApi } from "../../api/SaleApi";
import { ctx, idOf, nameOf } from "../../context";
import { SalesPage } from "../../pages/SalesPage";
import { AppPage } from "../../pages/shared/AppPage";
import { ListPage } from "../../pages/shared/ListPage";
import { createPlant, createSale } from "../../test_data";

When("the admin chooses Sell Plant", () => {
  SalesPage.startSale();
});

Given("the sale form offers {string} with {int} unit(s) at {float}", (name, quantity, price) => {
  createPlant({ name, quantity, price });
  AppPage.open("Sell Plant");
});

Given("the admin prepares to sell {string} unit(s) of {string}", (quantity, plant) => {
  SalesPage.prepare(idOf(plant), quantity);
});

Given("another admin session sells the last unit of {string}", (plant) => {
  createSale({ plant, quantity: 1 });
});

Given("the sale summary reads {string}", (summary) => {
  SalesPage.summary().should("be.visible").invoke("text").then((text) => {
    expect(text.trim().replace(/\s+/g, " ")).to.eq(summary);
  });
});

When("the sale is submitted", () => {
  SalesPage.submit();
});

Then("the plant choices for this scenario are:", (table) => {
  SalesPage.choices().should(($select) => {
    const options = AppPage.optionsOf($select).filter((option) => option.includes(ctx.tag));
    expect(options).to.deep.eq(table.rows().map(([choice]) => nameOf(choice)));
  });
});

Then("{string} is absent from the refreshed plant choices", (plant) => {
  SalesPage.choices().should(($select) => {
    expect(AppPage.optionsOf($select).join("\n")).not.to.include(nameOf(plant));
  });
});

Then("the reopened sale form offers {string} with {int} units", (plant, stock) => {
  AppPage.open("Sell Plant");
  SalesPage.choices().should(($select) => {
    expect(AppPage.optionsOf($select)).to.include(`${nameOf(plant)} (Stock: ${stock})`);
  });
});

Then("the sales list contains {string} with {int} units totalling {string} for Admin", (plant, qty, total) => {
  ListPage.list().should(($list) => {
    const row = ListPage.rows($list).find((sale) => sale.Plant === nameOf(plant));
    expect(row).to.include({ Quantity: String(qty), "Total price": total, Customer: "Admin" });
  });
});

function displayTime(timestamp) {
  return new Date(timestamp).toLocaleString("en-GB", {
    timeZone: "Asia/Colombo", day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).replace(" at ", ", ");
}

Then("the sales rows show their recorded local times and details:", (table) => {
  SaleApi.list(ctx.token, { search: ctx.tag }).its("body.data.content").then((sales) => {
    const expected = table.hashes().map((row) => {
      const plant = nameOf(row.Plant);
      const sale = sales.find((record) => record.plantName === plant);
      return {
        ...row,
        Plant: plant,
        "Sold date": displayTime(sale.soldDate),
        Customer: row.Customer === "user" ? Cypress.expose("clientUsername") : row.Customer,
      };
    });
    ListPage.list().should(($list) => {
      const rows = ListPage.rows($list);
      expect(rows).to.have.length(expected.length);
      expected.forEach((row, index) => expect(rows[index]).to.include(row));
      expect(Object.keys(rows[0])).to.deep.eq(["Plant", "Quantity", "Total price", "Sold date", "Customer", "Actions"]);
    });
    SalesPage.adminBadge().should("be.visible").and("have.text", "Admin");
  });
});

Then("each visible sale matches the search {string}", (search) => {
  ListPage.list().should(($list) => {
    for (const row of ListPage.rows($list)) {
      expect([row.Plant, row.Customer].some((text) => text.toLowerCase().includes(search))).to.eq(true);
    }
  });
});

Then("only the client purchase of {string} is listed", (plant) => {
  ListPage.list().should(($list) => {
    const rows = ListPage.rows($list);
    expect(rows).to.have.length(1);
    expect(rows[0]).to.include({ Plant: nameOf(plant), Customer: Cypress.expose("clientUsername") });
  });
});

When("the admin opens an empty sales list", () => {
  // Exercise the unfiltered empty page when possible. Never clear existing sales.
  SaleApi.list(ctx.token).its("body.data.totalElements").then((count) => {
    AppPage.open("Sales", count ? { search: ctx.tag } : {});
  });
});

function checkPageSize(size) {
  SalesPage.pageRequest().then(({ request, response }) => {
    expect(Number(request.query.size), "requested page size").to.eq(size);
    expect(response.statusCode).to.eq(200);
    expect(response.body.data.size).to.eq(size);
  });
}

Given("the Sales link with page size {int} loads {int} rows per page", (size, expected) => {
  SalesPage.openLink(size);
  checkPageSize(expected);
  ListPage.list().should("be.visible");
});

When("the Sales link with page size {int} is opened", (size) => {
  SalesPage.openLink(size);
});

Then("Sales requests {int} rows per page", (size) => {
  checkPageSize(size);
});
