/** Sales in the Admin App (Swagger: /api/admin/sales). What clients buy is listed here too. */
const PATH = "/api/admin/sales";

export const SaleApi = {
  // body: { plantId, quantity }
  create: (token, body) => cy.apiRequest("POST", PATH, { token, body }),
  remove: (token, id) => cy.apiRequest("DELETE", `${PATH}/${id}`, { token }),
  // query: { search, customerType, soldFrom, soldTo, page, size, sortBy, sortDir }
  list: (token, query) => cy.apiRequest("GET", PATH, { token, query }),
};
