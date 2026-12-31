/** What a logged-in client can buy and has bought (Swagger: /api/client/purchases). */
const PATH = "/api/client/purchases";

export const PurchaseApi = {
  // body: { plantId, quantity }
  create: (token, body) => cy.apiRequest("POST", PATH, { token, body }),
  // query: { page, size, sortBy, sortDir }
  list: (token, query) => cy.apiRequest("GET", PATH, { token, query }),
  // What the Buy Plant page shows: price and available stock
  buyInfo: (token, plantId) => cy.apiRequest("GET", `/api/client/plants/${plantId}/buy-info`, { token }),
};
