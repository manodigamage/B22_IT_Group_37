/**
 * Step definitions for Module M6: Buy Plant, My Purchases and Admin Dashboard (TC-151 – TC-180).
 *
 * Calls only API clients (PurchaseApi, DashboardApi, SaleApi, PlantApi, CategoryApi, UserApi)
 * and page objects (AppPage, ListPage, BuyPlantPage, DashboardPage). No DOM locators or raw
 * cy.request / cy.visit calls appear in this file.
 */
import { Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { CategoryApi } from "../../api/CategoryApi";
import { DashboardApi } from "../../api/DashboardApi";
import { PlantApi } from "../../api/PlantApi";
import { PurchaseApi } from "../../api/PurchaseApi";
import { SaleApi } from "../../api/SaleApi";
import { UserApi } from "../../api/UserApi";
import { ctx, idOf, nameOf } from "../../context";
import { BuyPlantPage } from "../../pages/BuyPlantPage";
import { DashboardPage } from "../../pages/DashboardPage";
import { AppPage } from "../../pages/shared/AppPage";
import { ListPage } from "../../pages/shared/ListPage";
import {
  asAdmin,
  changePlant,
  createCategory,
  createClient,
  createPlant,
  createSale,
  logInClient,
} from "../../test_data";

const ISO_UTC_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

const formatMoney = (n) =>
  Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const formatCount = (n) => Number(n).toLocaleString("en-US");

const parseNumber = (text) => Number(String(text).replace(/,/g, "").trim());

/** Normalizes fields from GET /api/client/plants/{id}/buy-info. */
function extractBuyInfo(data) {
  const stock = data.availableStock ?? data.stock ?? data.quantity;
  return {
    plantName: data.plantName ?? data.name,
    unitPrice: Number(data.unitPrice ?? data.price),
    availableStock: Number(stock),
    outOfStock:
      typeof data.outOfStock === "boolean"
        ? data.outOfStock
        : typeof data.inStock === "boolean"
          ? !data.inStock
          : Number(stock) === 0,
  };
}

/** Normalizes a purchase row from POST or GET /api/client/purchases. */
function extractPurchase(item) {
  return {
    id: item.id,
    plantName: item.plantName ?? item.name,
    quantity: Number(item.quantity),
    unitPrice: Number(item.unitPrice ?? item.price),
    totalPrice: Number(item.totalPrice ?? item.total),
    purchaseDate: item.purchasedAt ?? item.purchaseDate ?? item.soldAt ?? item.createdAt,
  };
}

/** Normalizes GET /api/admin/dashboard/summary fields across nested or flat Swagger shapes. */
function extractDashboardSummary(data) {
  const categories = data.categories || {};
  const plants = data.plants || {};
  const sales = data.sales || {};
  const users = data.clientUsers || data.users || {};

  const rawRevenue = sales.revenue ?? sales.totalRevenue ?? data.totalRevenue ?? data.revenue;
  return {
    mainCategories: Number(categories.main ?? categories.mainCategories ?? data.mainCategories),
    subCategories: Number(categories.sub ?? categories.subCategories ?? data.subCategories),
    totalCategories: Number(
      categories.total ??
        data.totalCategories ??
        Number(categories.main ?? categories.mainCategories ?? data.mainCategories) +
          Number(categories.sub ?? categories.subCategories ?? data.subCategories)
    ),
    totalPlants: Number(plants.total ?? plants.totalPlants ?? data.totalPlants),
    lowStock: Number(plants.lowStock ?? plants.lowStockPlants ?? data.lowStockPlants ?? data.lowStock),
    totalSales: Number(sales.total ?? sales.totalSales ?? data.totalSales),
    revenue: Number(rawRevenue),
    rawRevenue,
    totalUsers: Number(users.total ?? users.totalUsers ?? data.totalClientUsers ?? data.totalUsers),
    activeUsers: Number(users.active ?? users.activeUsers ?? data.activeClientUsers ?? data.activeUsers),
    inactiveUsers: Number(users.inactive ?? users.inactiveUsers ?? data.inactiveClientUsers ?? data.inactiveUsers),
  };
}

/** Fetches all items across pages from a paginated Admin list API. */
function fetchAllAdminItems(api, token) {
  const items = [];
  function loadPage(page) {
    return api.list(token, { page, size: 100 }).then((res) => {
      expect(res.status).to.eq(200);
      const content = res.body.data.content || [];
      items.push(...content);
      const totalPages = res.body.data.totalPages ?? 1;
      if (page < totalPages) return loadPage(page + 1);
      return { items, totalElements: res.body.data.totalElements ?? items.length };
    });
  }
  return loadPage(1);
}

/** Parses a raw test value for TC-159 validation matrix. */
function parseRawInput(raw, isPlantField = false) {
  if (raw === "(omitted)") return undefined;
  if (isPlantField && ctx.ids[raw]) return idOf(raw);
  if (/^-?\d+(\.\d+)?$/.test(raw)) return Number(raw);
  return raw;
}

// ================================================================ API: Buy Info

When("the purchase details of {string} are requested", (plantLabel) => {
  cy.then(() => PurchaseApi.buyInfo(ctx.token, idOf(plantLabel)).as("lastResponse"));
});

Then(
  "the purchase details show {string} at unit price {float} with {int} in stock",
  (plantLabel, expectedPrice, expectedStock) => {
    cy.get("@lastResponse").then((res) => {
      const info = extractBuyInfo(res.body.data);
      expect(info.plantName, "plant name").to.eq(nameOf(plantLabel));
      expect(info.unitPrice, "unit price").to.eq(expectedPrice);
      expect(info.availableStock, "available stock").to.eq(expectedStock);
      expect(info.outOfStock, "outOfStock flag").to.eq(false);
    });
  }
);

Then(
  "the purchase details show {string} as out of stock with {int} available",
  (plantLabel, expectedStock) => {
    cy.get("@lastResponse").then((res) => {
      const info = extractBuyInfo(res.body.data);
      expect(info.plantName, "plant name").to.eq(nameOf(plantLabel));
      expect(info.availableStock, "available stock").to.eq(expectedStock);
      expect(info.outOfStock, "outOfStock flag").to.eq(true);
    });
  }
);

/** Records the current total number of purchases visible to ctx.token before an action. */
function rememberPurchaseBaseline() {
  if (!ctx.token) return;
  PurchaseApi.list(ctx.token, { page: 1, size: 100 }).then((res) => {
    if (res.status === 200 && res.body.data) {
      ctx.vars.purchaseBaselineCount = Number(
        res.body.data.totalElements ?? (res.body.data.content || []).length
      );
    }
  });
}

// ================================================================ API: Create Purchase

When("the client purchases {int} of {string}", (quantity, plantLabel) => {
  cy.then(() => rememberPurchaseBaseline());
  cy.then(() =>
    PurchaseApi.create(ctx.token, { plantId: idOf(plantLabel), quantity }).as("lastResponse")
  );
});

When("a raw purchase is submitted with plant {string} and quantity {string}", (plant, quantity) => {
  cy.then(() => rememberPurchaseBaseline());
  cy.then(() => {
    const body = {};
    const parsedPlant = parseRawInput(plant, true);
    const parsedQty = parseRawInput(quantity, false);
    if (parsedPlant !== undefined) body.plantId = parsedPlant;
    if (parsedQty !== undefined) body.quantity = parsedQty;
    PurchaseApi.create(ctx.token, body).as("lastResponse");
  });
});

When("a raw purchase is submitted with plant {string} and text quantity {string}", (plant, quantityText) => {
  cy.then(() => rememberPurchaseBaseline());
  cy.then(() => {
    PurchaseApi.create(ctx.token, { plantId: idOf(plant), quantity: String(quantityText) }).as("lastResponse");
  });
});

Then(
  "the purchase of {int} {string} at {float} totaling {float} in UTC leaves {int} in stock and a sale for {string}",
  (qty, plantLabel, unitPrice, totalPrice, remainingStock, customer) => {
    cy.get("@lastResponse").then((res) => {
      const purchase = extractPurchase(res.body.data);
      expect(purchase.plantName, "purchased plant").to.eq(nameOf(plantLabel));
      expect(purchase.quantity, "purchased quantity").to.eq(qty);
      expect(purchase.unitPrice, "unit price").to.eq(unitPrice);
      expect(purchase.totalPrice, "total price").to.eq(totalPrice);
      expect(String(purchase.purchaseDate), "UTC ISO timestamp").to.match(ISO_UTC_REGEX);
    });

    cy.then(() => PurchaseApi.buyInfo(ctx.token, idOf(plantLabel))).then((res) => {
      expect(res.status).to.eq(200);
      expect(extractBuyInfo(res.body.data).availableStock, "remaining stock").to.eq(remainingStock);
    });

    asAdmin((adminToken) =>
      SaleApi.list(adminToken, { search: nameOf(plantLabel), size: 50 }).then((res) => {
        expect(res.status).to.eq(200);
        const match = (res.body.data.content || []).find(
          (s) => s.plantName === nameOf(plantLabel) && s.customer === nameOf(customer)
        );
        expect(match, `Admin Sales entry for ${nameOf(customer)}`).to.exist;
        expect(Number(match.quantity), "sale quantity in Admin Sales").to.eq(qty);
        expect(Number(match.totalPrice ?? match.total), "sale total in Admin Sales").to.eq(totalPrice);
      })
    );
  }
);

Then(
  "the purchase total is {float} and {string} is now out of stock with {int} available",
  (expectedTotal, plantLabel, expectedStock) => {
    cy.get("@lastResponse").then((res) => {
      const purchase = extractPurchase(res.body.data);
      expect(purchase.totalPrice, "total price").to.eq(expectedTotal);
    });
    cy.then(() => PurchaseApi.buyInfo(ctx.token, idOf(plantLabel))).then((res) => {
      expect(res.status).to.eq(200);
      const info = extractBuyInfo(res.body.data);
      expect(info.availableStock, "remaining stock").to.eq(expectedStock);
      expect(info.outOfStock, "outOfStock flag").to.eq(true);
    });
  }
);

function verifyUnchangedStockAndPurchaseCount(plantLabel, expectedStock, expectedAddedPurchases) {
  cy.then(() => PurchaseApi.buyInfo(ctx.token, idOf(plantLabel))).then((res) => {
    expect(res.status).to.eq(200);
    expect(extractBuyInfo(res.body.data).availableStock, `stock of ${plantLabel}`).to.eq(expectedStock);
  });
  cy.then(() => PurchaseApi.list(ctx.token, { page: 1, size: 100 })).then((res) => {
    expect(res.status).to.eq(200);
    const rows = (res.body.data.content || []).map(extractPurchase);
    const forPlant = rows.filter((r) => r.plantName === nameOf(plantLabel)).length;
    expect(forPlant, `purchases recorded for ${plantLabel}`).to.eq(expectedAddedPurchases);
    if (ctx.vars.purchaseBaselineCount !== undefined) {
      const currentTotal = Number(res.body.data.totalElements ?? rows.length);
      expect(currentTotal - ctx.vars.purchaseBaselineCount, "change in purchase count").to.eq(
        expectedAddedPurchases
      );
    }
  });
}

Then(
  "the quantity error is {string} with {string} stock still {int} and {int} purchases",
  (expectedError, plantLabel, expectedStock, expectedPurchases) => {
    cy.get("@lastResponse").then((res) => {
      const actual = res.body.errors?.quantity ?? res.body.message;
      expect(actual, "quantity validation error").to.eq(expectedError);
    });
    verifyUnchangedStockAndPurchaseCount(plantLabel, expectedStock, expectedPurchases);
  }
);

Then(
  "the response message is {string} with {string} stock still {int} and {int} purchases",
  (expectedMessage, plantLabel, expectedStock, expectedPurchases) => {
    cy.get("@lastResponse").then((res) => {
      expect(res.body.message, "conflict message").to.eq(expectedMessage);
    });
    verifyUnchangedStockAndPurchaseCount(plantLabel, expectedStock, expectedPurchases);
  }
);

Then(
  "the validation field {string} reports {string} with {string} stock still {int} and {int} purchases",
  (field, expectedError, plantLabel, expectedStock, expectedPurchases) => {
    cy.get("@lastResponse").then((res) => {
      const errors = res.body.errors || {};
      const actual =
        field === "plantId"
          ? errors.plantId ?? errors.plant ?? res.body.message
          : errors[field] ?? res.body.message;
      expect(actual, `error for ${field}`).to.eq(expectedError);
      if (Object.keys(errors).length > 0) {
        expect(Object.keys(errors).length, "one message per invalid field").to.eq(1);
      }
    });
    verifyUnchangedStockAndPurchaseCount(plantLabel, expectedStock, expectedPurchases);
  }
);

Then(
  "the response reports quantity error {string} and plant error {string} with {int} purchases",
  (qtyError, plantError, expectedAddedPurchases) => {
    cy.get("@lastResponse").then((res) => {
      const errors = res.body.errors || {};
      expect(errors.quantity, "quantity error").to.eq(qtyError);
      expect(errors.plantId ?? errors.plant, "plant error").to.eq(plantError);
    });
    cy.then(() => PurchaseApi.list(ctx.token, { page: 1, size: 100 })).then((res) => {
      expect(res.status).to.eq(200);
      const rows = (res.body.data.content || []).map(extractPurchase);
      const forSoldOut = rows.filter((r) => r.plantName === nameOf("Sold Out")).length;
      expect(forSoldOut, "purchases recorded for Sold Out").to.eq(expectedAddedPurchases);
      if (ctx.vars.purchaseBaselineCount !== undefined) {
        const currentTotal = Number(res.body.data.totalElements ?? rows.length);
        expect(currentTotal - ctx.vars.purchaseBaselineCount, "change in purchase count").to.eq(
          expectedAddedPurchases
        );
      }
    });
  }
);

Then("{string} stock is {int} and the client has {int} purchase(s)", (plantLabel, stock, count) => {
  verifyUnchangedStockAndPurchaseCount(plantLabel, stock, count);
});

// ================================================================ API & UI: Seeded Purchases (TC-160..162, 174, 176)

Given(
  "a client {string} with 4 purchases and another client {string} with 1 purchase exist",
  (mainClient, otherClient) => {
    createClient({ name: mainClient });
    createClient({ name: otherClient });

    const specs = [
      { label: "Alpha Fern", price: "100.00", stock: "20", buyQty: 2 }, // total 200.00 (oldest)
      { label: "Delta Fern", price: "300.00", stock: "20", buyQty: 4 }, // total 1200.00
      { label: "Bravo Fern", price: "500.00", stock: "20", buyQty: 1 }, // total 500.00
      { label: "Charlie Fern", price: "250.00", stock: "20", buyQty: 3 }, // total 750.00 (newest)
    ];

    specs.forEach((s) => createPlant({ name: s.label, price: s.price, quantity: s.stock }));
    createPlant({ name: "Other User Fern", price: "400.00", quantity: "10" });

    ctx.vars.seededPurchases = [];
    logInClient(mainClient).then(({ token }) => {
      specs.forEach((s) => {
        cy.then(() => PurchaseApi.create(token, { plantId: idOf(s.label), quantity: s.buyQty })).then((res) => {
          expect(res.status, `seeding purchase of ${s.label}`).to.eq(201);
          ctx.vars.seededPurchases.push(extractPurchase(res.body.data));
        });
      });
    });

    createSale({ plant: "Other User Fern", quantity: 1, customer: otherClient });
  }
);

Given("a client {string} has 4 purchases suited for sorting checks", (clientLabel) => {
  createClient({ name: clientLabel });
  const specs = [
    { label: "Alpha Fern", price: "400.00", stock: "20", buyQty: 2 }, // total 800.00
    { label: "Delta Fern", price: "150.00", stock: "20", buyQty: 2 }, // total 300.00 (same qty=2, higher ID)
    { label: "Bravo Fern", price: "500.00", stock: "20", buyQty: 1 }, // total 500.00
    { label: "Charlie Fern", price: "300.00", stock: "20", buyQty: 4 }, // total 1200.00
  ];
  specs.forEach((s) => createPlant({ name: s.label, price: s.price, quantity: s.stock }));

  ctx.vars.seededPurchases = [];
  logInClient(clientLabel).then(({ token }) => {
    specs.forEach((s) => {
      cy.then(() => PurchaseApi.create(token, { plantId: idOf(s.label), quantity: s.buyQty })).then((res) => {
        expect(res.status).to.eq(201);
        ctx.vars.seededPurchases.push(extractPurchase(res.body.data));
      });
    });
  });
});

When("the client requests their purchases", () => {
  cy.then(() => PurchaseApi.list(ctx.token).as("lastResponse"));
});

When("the client requests their purchases with page {string} and size {string}", (page, size) => {
  cy.then(() => PurchaseApi.list(ctx.token, { page, size }).as("lastResponse"));
});

When("the client requests their purchases sorted by {string} {string}", (sortBy, sortDir) => {
  cy.then(() => PurchaseApi.list(ctx.token, { sortBy, sortDir }).as("lastResponse"));
});

When("the client requests their purchases with parameter {string} set to {string}", (param, value) => {
  cy.then(() => PurchaseApi.list(ctx.token, { [param]: value }).as("lastResponse"));
});

Then(
  "the purchases page metadata is page {int} of {int} with size {int} and {int} own purchases newest first",
  (expectedPage, expectedTotalPages, expectedSize, expectedCount) => {
    cy.get("@lastResponse").then((res) => {
      const data = res.body.data;
      const rows = (data.content || []).map(extractPurchase);
      const expectedNewestFirst = [...ctx.vars.seededPurchases].reverse();

      expect(Number(data.page ?? data.pageNumber), "current page").to.eq(expectedPage);
      expect(Number(data.totalPages), "total pages").to.eq(expectedTotalPages);
      expect(Number(data.size ?? data.pageSize), "page size").to.eq(expectedSize);
      expect(Number(data.totalElements ?? rows.length), "total elements").to.eq(expectedCount);
      expect(rows.length, "returned row count").to.eq(expectedCount);

      rows.forEach((row, idx) => {
        const exp = expectedNewestFirst[idx];
        expect(row.id, `row ${idx} id`).to.eq(exp.id);
        expect(row.plantName, `row ${idx} plantName`).to.eq(exp.plantName);
        expect(row.quantity, `row ${idx} quantity`).to.eq(exp.quantity);
        expect(row.unitPrice, `row ${idx} unitPrice`).to.eq(exp.unitPrice);
        expect(row.totalPrice, `row ${idx} totalPrice`).to.eq(exp.totalPrice);
        expect(String(row.purchaseDate), `row ${idx} UTC date`).to.match(ISO_UTC_REGEX);
        expect(row.plantName, "excludes other client purchase").to.not.eq(nameOf("Other User Fern"));
      });
    });
  }
);

Then("the purchases response is the last page with the {int} oldest purchases", (expectedCount) => {
  cy.get("@lastResponse").then((res) => {
    const data = res.body.data;
    const rows = (data.content || []).map(extractPurchase);
    const expectedOldestTwo = [...ctx.vars.seededPurchases].reverse().slice(2);

    expect(Number(data.page ?? data.pageNumber), "page number").to.eq(2);
    expect(Number(data.totalPages), "total pages").to.eq(2);
    if (typeof data.last === "boolean") expect(data.last, "last page flag").to.eq(true);
    expect(rows.length, "records on page 2").to.eq(expectedCount);
    expect(rows.map((r) => r.id), "oldest purchase IDs").to.deep.eq(expectedOldestTwo.map((r) => r.id));
  });
});

Then("the returned purchases are ordered by {string} {string}", (sortBy, sortDir) => {
  cy.get("@lastResponse").then((res) => {
    const rows = (res.body.data.content || []).map(extractPurchase);
    const factor = sortDir === "asc" ? 1 : -1;
    expect(rows.length, "returned rows to check sorting").to.be.greaterThan(1);

    for (let i = 0; i < rows.length - 1; i += 1) {
      const a = rows[i];
      const b = rows[i + 1];
      const va = a[sortBy];
      const vb = b[sortBy];
      const cmp =
        typeof va === "string"
          ? va.localeCompare(vb, undefined, { sensitivity: "base" })
          : va - vb;
      expect(cmp * factor, `pair ${i} (${va} vs ${vb}) ordered by ${sortBy} ${sortDir}`).to.be.at.most(0);
      if (cmp === 0) {
        expect(a.id, `equal ${sortBy} values ordered by ascending ID`).to.be.lessThan(b.id);
      }
    }
  });
});

Then("the query error for {string} starts with {string}", (param, prefix) => {
  cy.get("@lastResponse").then((res) => {
    const actual = res.body.errors?.[param] ?? res.body.message ?? "";
    expect(String(actual), `validation message for ${param}`).to.match(
      new RegExp(`^${Cypress._.escapeRegExp(prefix)}`)
    );
  });
});

// ================================================================ API: Dashboard (TC-163..165)

Given("M6 dashboard seed records exist", () => {
  createCategory({ name: "M6Main" });
  createCategory({ name: "M6Sub", parent: "M6Main" });
  createPlant({ name: "Zero Fern", category: "M6Sub", price: "500.00", quantity: "0" });
  createPlant({ name: "Low4 Fern", category: "M6Sub", price: "600.00", quantity: "4" });
  createPlant({ name: "Ok5 Fern", category: "M6Sub", price: "700.00", quantity: "5" });
  createPlant({ name: "Sale Fern", category: "M6Sub", price: "900.00", quantity: "10" });
  createClient({ name: "m6active" });
  createClient({ name: "m6inactive", status: "Inactive" });
  createSale({ plant: "Sale Fern", quantity: 1 });
  createSale({ plant: "Sale Fern", quantity: 2, customer: "m6active" });
});

Given("the current dashboard summary is recorded before adding low-stock plants and sales", () => {
  createCategory({ name: "M6Main" });
  createCategory({ name: "M6Sub", parent: "M6Main" });
  createClient({ name: "Kasun" });
  createPlant({ name: "Admin Sale Fern", category: "M6Sub", price: "900.00", quantity: "10" });
  createPlant({ name: "Buyinfo Fern", category: "M6Sub", price: "1500.00", quantity: "12" });

  asAdmin((adminToken) =>
    DashboardApi.summary(adminToken).then((res) => {
      expect(res.status).to.eq(200);
      ctx.vars.baselineDashboard = extractDashboardSummary(res.body.data);
    })
  );

  createPlant({ name: "Zero Fern", category: "M6Sub", price: "800.00", quantity: "0" });
  createPlant({ name: "Low4 Fern", category: "M6Sub", price: "650.00", quantity: "4" });
  createPlant({ name: "Ok5 Fern", category: "M6Sub", price: "750.00", quantity: "5" });
  createSale({ plant: "Admin Sale Fern", quantity: 1 });
  createSale({ plant: "Buyinfo Fern", quantity: 1, customer: "Kasun" });
});

When("the dashboard summary is requested", () => {
  cy.then(() => DashboardApi.summary(ctx.token).as("lastResponse"));
});

Then("every dashboard summary count matches the admin lists", () => {
  cy.get("@lastResponse").then((summaryRes) => {
    const summary = extractDashboardSummary(summaryRes.body.data);

    asAdmin((adminToken) => {
      fetchAllAdminItems(CategoryApi, adminToken).then(({ items: categories, totalElements }) => {
        const mains = categories.filter((c) => !c.parentId).length;
        const subs = categories.filter((c) => Boolean(c.parentId)).length;
        expect(summary.mainCategories, "main categories count").to.eq(mains);
        expect(summary.subCategories, "sub-categories count").to.eq(subs);
        expect(summary.totalCategories, "total categories count").to.eq(totalElements);
      });

      fetchAllAdminItems(PlantApi, adminToken).then(({ items: plants, totalElements }) => {
        const low = plants.filter((p) => Number(p.quantity) < 5).length;
        expect(summary.totalPlants, "total plants count").to.eq(totalElements);
        expect(summary.lowStock, "low stock plants count").to.eq(low);
      });

      fetchAllAdminItems(SaleApi, adminToken).then(({ items: sales, totalElements }) => {
        const revenue = sales.reduce((sum, s) => sum + Number(s.totalPrice ?? s.total ?? 0), 0);
        expect(summary.totalSales, "total sales count").to.eq(totalElements);
        expect(Number(summary.revenue.toFixed(2)), "total revenue").to.eq(Number(revenue.toFixed(2)));
      });

      fetchAllAdminItems(UserApi, adminToken).then(({ items: users, totalElements }) => {
        expect(users.some((u) => String(u.username).toLowerCase() === "admin"), "Admin excluded from users").to.eq(
          false
        );
        const active = users.filter((u) => /^active$/i.test(u.status)).length;
        const inactive = users.filter((u) => /^inactive$/i.test(u.status)).length;
        expect(summary.totalUsers, "total client users").to.eq(totalElements);
        expect(summary.activeUsers, "active client users").to.eq(active);
        expect(summary.inactiveUsers, "inactive client users").to.eq(inactive);
      });
    });
  });
});

Then(
  "dashboard low stock rose by {int} while sales rose by {int} and revenue rose by {float}",
  (lowStockDelta, salesDelta, revenueDelta) => {
    cy.get("@lastResponse").then((res) => {
      const before = ctx.vars.baselineDashboard;
      const after = extractDashboardSummary(res.body.data);

      expect(after.lowStock - before.lowStock, "low stock delta (counts 0 and 4, excludes 5)").to.eq(lowStockDelta);
      expect(after.totalSales - before.totalSales, "sales total delta").to.eq(salesDelta);
      expect(Number((after.revenue - before.revenue).toFixed(2)), "revenue delta").to.eq(
        Number(revenueDelta.toFixed(2))
      );
      if (typeof after.rawRevenue === "string") {
        expect(after.rawRevenue, "revenue formatted with 2 decimals").to.match(/\.\d{2}$/);
      }
    });
  }
);

// ================================================================ UI: Buy Plant (TC-166..173)

Then(
  "the Buy Plant card displays {string} with unit price {string}, stock {string} and total {string}",
  (plantLabel, unitPrice, stock, totalPrice) => {
    BuyPlantPage.cardSummary().should((card) => {
      expect(card.text, "plant name on Buy Plant card").to.include(nameOf(plantLabel));
      expect(card.unitPrice, "Unit Price").to.eq(unitPrice);
      expect(card.availableStock, "Available Stock").to.eq(stock);
      expect(card.totalPrice, "Total Price").to.eq(totalPrice);
    });
  }
);

Then("purchase confirmation is enabled", () => {
  BuyPlantPage.confirmButton().should("be.enabled");
});

Then("purchase confirmation is disabled", () => {
  BuyPlantPage.confirmButton().should("be.disabled");
});

When("the purchase quantity is changed to {string} and then {string}", (firstQty, secondQty) => {
  BuyPlantPage.markCurrentDocument();
  BuyPlantPage.enterQuantity(firstQty);
  BuyPlantPage.cardSummary().then((card) => {
    ctx.vars.totalAfterFirstChange = card.totalPrice;
  });
  BuyPlantPage.enterQuantity(secondQty);
  BuyPlantPage.cardSummary().then((card) => {
    ctx.vars.totalAfterSecondChange = card.totalPrice;
  });
});

Then(
  "Total Price updated to {string} and then {string} without reloading the page",
  (firstTotal, secondTotal) => {
    cy.then(() => {
      expect(ctx.vars.totalAfterFirstChange, "Total Price after first change").to.eq(firstTotal);
      expect(ctx.vars.totalAfterSecondChange, "Total Price after second change").to.eq(secondTotal);
    });
    BuyPlantPage.stayedOnSameDocument().should("eq", true);
  }
);

Given("a new client {string} is logged in", (label) => {
  createClient({ name: label });
  logInClient(label).then((login) => {
    ctx.token = login.token;
    ctx.uiSessions.client = login;
  });
});

Given("{string} bought {int} of {string} before its price changed to {float}", (client, qty, plant, newPrice) => {
  createSale({ plant, quantity: qty, customer: client });
  changePlant(plant, { price: newPrice });
});

When("the client buys {string} of {string} on the Buy Plant page", (quantity, plantLabel) => {
  AppPage.open("Buy Plant", { label: plantLabel });
  BuyPlantPage.confirmPurchase(quantity);
});

When("the client confirms a purchase of {string}", (quantity) => {
  rememberPurchaseBaseline();
  BuyPlantPage.confirmPurchase(quantity);
});

Then(
  "My Purchases lists {int} of {string} for {string}, leaving stock {int} and an Admin sale for {string}",
  (qty, plantLabel, formattedTotal, remainingStock, customer) => {
    ListPage.list().should(($list) => {
      const match = ListPage.rows($list).find((r) => r.Plant === nameOf(plantLabel));
      expect(match, "new row in My Purchases").to.exist;
      expect(match.Quantity, "quantity in My Purchases").to.eq(String(qty));
      expect(match["Total Price"], "total in My Purchases").to.eq(formattedTotal);
    });

    asAdmin((adminToken) => {
      PlantApi.getById(adminToken, idOf(plantLabel)).then((res) => {
        expect(Number(res.body.data.quantity), "remaining plant stock").to.eq(remainingStock);
      });
      cy.apiLogin("admin").then((adminLogin) => {
        ctx.uiSessions.admin = adminLogin;
        AppPage.open("Sales", { search: nameOf(plantLabel) });
        ListPage.list().should(($salesList) => {
          const saleRow = ListPage.rows($salesList).find(
            (r) => r.Plant === nameOf(plantLabel) && r.Customer === customer
          );
          expect(saleRow, `row in Admin Sales for ${customer}`).to.exist;
          expect(saleRow.Quantity, "Admin Sales quantity").to.eq(String(qty));
          expect(saleRow["Total price"], "Admin Sales total price").to.eq(formattedTotal);
        });
      });
    });
  }
);

Given(
  "the client enters quantity {string} on Buy Plant for {string} while the admin sells {int}",
  (clientQty, plantLabel, adminSoldQty) => {
    AppPage.open("Buy Plant", { label: plantLabel });
    BuyPlantPage.enterQuantity(clientQty);
    createSale({ plant: plantLabel, quantity: adminSoldQty });
  }
);

Then(
  "{string} is shown with {string} stock at {int} and {int} purchases",
  (expectedError, plantLabel, stock, purchases) => {
    AppPage.text(expectedError).should("be.visible");
    verifyUnchangedStockAndPurchaseCount(plantLabel, stock, purchases);
  }
);

When("the client submits the purchase form", () => {
  rememberPurchaseBaseline();
  BuyPlantPage.submit();
});

When("the purchase is cancelled", () => {
  BuyPlantPage.cancel();
});

Then("the {string} page for {string} is shown", (page, label) => {
  AppPage.address().should("eq", BuyPlantPage.exactAddressFor(page, label));
});

Given("a guest opens the {string} page for {string} and is redirected to Login", (page, label) => {
  AppPage.open(page, { label });
  AppPage.address().should("match", AppPage.addressPattern("Login"));
});

Given("a guest opens the {string} page and is redirected to Login", (page) => {
  AppPage.open(page);
  AppPage.address().should("match", AppPage.addressPattern("Login"));
});

// ================================================================ UI: My Purchases (TC-174..177)

When("the client opens My Purchases from the header", () => {
  BuyPlantPage.openMyPurchasesFromHeader();
});

Then(
  "My Purchases shows the client's 4 purchases newest first with dates and no edit or cancel actions",
  () => {
    const expectedNewestFirst = () => [...ctx.vars.seededPurchases].reverse();
    ListPage.list().should(($list) => {
      const rows = ListPage.rows($list);
      const expected = expectedNewestFirst();
      expect(rows.length, "4 own purchases").to.eq(4);
      rows.forEach((row, idx) => {
        const exp = expected[idx];
        expect(row.Plant, `row ${idx} Plant`).to.eq(exp.plantName);
        expect(row.Quantity, `row ${idx} Quantity`).to.eq(String(exp.quantity));
        expect(row["Unit Price"], `row ${idx} Unit Price`).to.eq(formatMoney(exp.unitPrice));
        expect(row["Total Price"], `row ${idx} Total Price`).to.eq(formatMoney(exp.totalPrice));
        expect(row["Purchase Date"], `row ${idx} Purchase Date`).to.not.be.empty;
        expect(row.Plant, "other client purchase excluded").to.not.eq(nameOf("Other User Fern"));
      });
    });
    BuyPlantPage.countPurchaseRowActions().should("eq", 0);
  }
);

When("My Purchases is sorted by {string} in {string} order", (column, direction) => {
  ListPage.sortBy(column);
  if (direction === "descending") {
    ListPage.sortBy(column);
  }
});

Then("the My Purchases rows appear in {string} {string} order", (column, direction) => {
  const factor = direction === "ascending" ? 1 : -1;
  const readValue = (row) => (column === "Plant" ? row.Plant : parseNumber(row[column]));

  ListPage.list().should(($list) => {
    const rows = ListPage.rows($list);
    expect(rows.length, "visible rows in My Purchases").to.be.greaterThan(1);

    for (let i = 0; i < rows.length - 1; i += 1) {
      const va = readValue(rows[i]);
      const vb = readValue(rows[i + 1]);
      const cmp =
        typeof va === "string"
          ? va.localeCompare(vb, undefined, { sensitivity: "base" })
          : va - vb;
      expect(cmp * factor, `row ${i} (${va}) vs row ${i + 1} (${vb}) sorted by ${column} ${direction}`).to.be.at.most(
        0
      );
    }
  });
});

Then(
  "My Purchases shows a row for {string} with quantity {string}, unit price {string} and total {string}",
  (plantLabel, qty, unitPrice, totalPrice) => {
    ListPage.list().should(($list) => {
      const match = ListPage.rows($list).find((r) => r.Plant === nameOf(plantLabel));
      expect(match, `My Purchases row for ${nameOf(plantLabel)}`).to.exist;
      expect(match.Quantity, "Quantity").to.eq(qty);
      expect(match["Unit Price"], "Unit Price").to.eq(unitPrice);
      expect(match["Total Price"], "Total Price").to.eq(totalPrice);
    });
  }
);

// ================================================================ UI: Dashboard (TC-178..180)

Then("{string} is highlighted in the admin navigation menu", (item) => {
  DashboardPage.isNavHighlighted(item).should("eq", true);
});

Then("the Dashboard displays all four summary cards with formatted metrics", () => {
  DashboardPage.readCards().should((cards) => {
    expect(cards.categories, "Categories card").to.not.eq(null);
    expect(cards.categories.text).to.include("Categories");
    expect(cards.categories.main, "Main categories").to.match(/^[\d,]+$/);
    expect(cards.categories.sub, "Sub-categories").to.match(/^[\d,]+$/);

    expect(cards.plants, "Plants card").to.not.eq(null);
    expect(cards.plants.text).to.include("Plants");
    expect(cards.plants.total, "Total plants").to.match(/^[\d,]+$/);
    expect(cards.plants.lowStock, "Low stock").to.match(/^[\d,]+$/);

    expect(cards.sales, "Sales card").to.not.eq(null);
    expect(cards.sales.text).to.include("Sales");
    expect(cards.sales.total, "Total sales").to.match(/^[\d,]+$/);
    expect(cards.sales.revenue, "Total revenue with 2 decimals").to.match(/^[\d,]+\.\d{2}$/);

    expect(cards.clientUsers, "Client Users card").to.not.eq(null);
    expect(cards.clientUsers.text).to.include("Client Users");
    expect(cards.clientUsers.total, "Total client users").to.match(/^[\d,]+$/);
    expect(cards.clientUsers.active, "Active client users").to.match(/^[\d,]+$/);
    expect(cards.clientUsers.inactive, "Inactive client users").to.match(/^[\d,]+$/);
  });
});

Then("every Dashboard card value matches the Categories, Plants, Sales and Users list pages", () => {
  DashboardPage.readCards().then((cards) => {
    DashboardPage.collectAdminListsFromUi().then((lists) => {
      const mainCount = lists.categories.filter((r) => !r.Parent).length;
      const subCount = lists.categories.filter((r) => Boolean(r.Parent)).length;
      expect(cards.categories.main, "Main categories vs Categories list").to.eq(formatCount(mainCount));
      expect(cards.categories.sub, "Sub-categories vs Categories list").to.eq(formatCount(subCount));

      const lowStockCount = lists.plants.filter((r) => {
        const qty = parseInt(String(r.Quantity), 10);
        return qty >= 0 && qty < 5;
      }).length;
      expect(cards.plants.total, "Total plants vs Plants list").to.eq(formatCount(lists.plants.length));
      expect(cards.plants.lowStock, "Low stock (0-4, excludes 5) vs Plants list").to.eq(formatCount(lowStockCount));

      const revenueSum = lists.sales.reduce((sum, r) => sum + parseNumber(r["Total price"]), 0);
      expect(cards.sales.total, "Total sales vs Sales list").to.eq(formatCount(lists.sales.length));
      expect(cards.sales.revenue, "Total revenue vs Sales list sum").to.eq(formatMoney(revenueSum));

      expect(
        lists.users.some((r) => String(r.Username).toLowerCase() === "admin"),
        "Users list excludes admin"
      ).to.eq(false);
      const activeCount = lists.users.filter((r) => r.Status === "Active").length;
      const inactiveCount = lists.users.filter((r) => r.Status === "Inactive").length;
      expect(cards.clientUsers.total, "Client Users total vs Users list").to.eq(formatCount(lists.users.length));
      expect(cards.clientUsers.active, "Active users vs Users list").to.eq(formatCount(activeCount));
      expect(cards.clientUsers.inactive, "Inactive users vs Users list").to.eq(formatCount(inactiveCount));
    });
  });
});
