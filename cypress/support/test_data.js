/**
 * Creates set-up data through the API, because that is much faster than filling in forms.
 * The shared steps ("these plants exist:") use these functions, and the steps of your module can use them too:
 *
 *   createPlant({ name: "Fern", price: "12.50" });
 *
 * Names are labels: the app gets a unique name that starts with the label (see newName in context.js).
 * Everything is deleted after the scenario (see cleanup.js).
 */
import { AccountApi } from "./api/AccountApi";
import { CategoryApi } from "./api/CategoryApi";
import { PlantApi } from "./api/PlantApi";
import { PurchaseApi } from "./api/PurchaseApi";
import { SaleApi } from "./api/SaleApi";
import { UserApi } from "./api/UserApi";
import { ctx, idOf, nameOf, newName } from "./context";

/** Runs work(token) as the admin, without changing who is logged in for the scenario itself. */
export function asAdmin(work) {
  return cy
    .then(() => ctx.adminToken || cy.apiLogin("admin").then(({ token }) => token))
    .then((token) => {
      ctx.adminToken = token;
      return work(token);
    });
}

/** Set-up must never fail quietly: this stops the scenario and shows what the app answered. */
function mustWork(what) {
  return ({ status, body }) => {
    expect(status, `set-up: ${what} (the app answered: ${JSON.stringify(body)})`).to.be.within(200, 299);
  };
}

/** Table cells are text, and a cell or a whole column can be left out. */
const numberIn = (cell, otherwise) => (cell === undefined || cell === "" ? otherwise : Number(cell));

/** parent: left out for a main category. */
export function createCategory({ name, parent }) {
  asAdmin((token) =>
    CategoryApi.create(token, { name: newName("category", name), parentId: parent ? idOf(parent) : null })
  ).then(mustWork(`category "${name}"`));
}

/** category: a sub-category. It is created if it doesn't exist yet. Left out: price 10, quantity 10. */
export function createPlant({ name, category, price, quantity }) {
  const sub = category || "Any";
  cy.then(() => {
    if (ctx.names[sub]) return;
    if (!ctx.names["main category"]) createCategory({ name: "main category" });
    createCategory({ name: sub, parent: "main category" });
  });
  asAdmin((token) =>
    PlantApi.create(token, {
      name: newName("plant", name),
      categoryId: idOf(sub),
      price: numberIn(price, 10),
      quantity: numberIn(quantity, 10),
    })
  ).then(mustWork(`plant "${name}"`));
}

/** changes: { price } or { quantity }. The rest of the plant stays as it is. */
export function changePlant(label, changes) {
  asAdmin((token) =>
    PlantApi.getById(token, idOf(label)).then((res) => {
      const { name, categoryId, price, quantity } = res.body.data;
      return PlantApi.update(token, idOf(label), { name, categoryId, price, quantity, ...changes });
    })
  ).then(mustWork(`changing plant "${label}"`));
}

/** status: "Inactive", or left out for an active client. */
export function createClient({ name, status }) {
  const password = Cypress.expose("newClientPassword");
  cy.then(() => {
    const username = newName("client", name);
    return AccountApi.registerLikeThePage({
      fullName: `Test ${name}`,
      email: `${username}@example.com`,
      username,
      password,
      confirmPassword: password,
    });
  }).then(mustWork(`client "${name}"`));

  if (/^inactive$/i.test(status)) {
    asAdmin((token) => UserApi.deactivate(token, idOf(name))).then(mustWork(`deactivating "${name}"`));
  }
}

/** customer: a client made with createClient, or left out for a sale by the admin. Left out: quantity 1. */
export function createSale({ plant, quantity, customer }) {
  const sale = () => ({ plantId: idOf(plant), quantity: numberIn(quantity, 1) });
  if (customer) {
    logInClient(customer)
      .then(({ token }) => PurchaseApi.create(token, sale()))
      .then(mustWork(`"${plant}" bought by "${customer}"`));
  } else {
    asAdmin((token) => SaleApi.create(token, sale())).then(mustWork(`sale of "${plant}"`));
  }
}

/** Logs in a client made with createClient. Yields { token, user, ... }. */
export function logInClient(label) {
  return cy.then(() => cy.apiLogin("client", nameOf(label), Cypress.expose("newClientPassword")));
}
