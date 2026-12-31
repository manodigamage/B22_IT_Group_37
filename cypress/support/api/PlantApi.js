/** Plants in the Admin App (Swagger: /api/admin/plants). */
import { remember } from "../context";

const PATH = "/api/admin/plants";

export const PlantApi = {
  // body: { name, categoryId, price, quantity } - categoryId is a sub-category
  create: (token, body) => cy.apiRequest("POST", PATH, { token, body }).then(remember("plant")),
  getById: (token, id) => cy.apiRequest("GET", `${PATH}/${id}`, { token }),
  update: (token, id, body) => cy.apiRequest("PUT", `${PATH}/${id}`, { token, body }),
  remove: (token, id) => cy.apiRequest("DELETE", `${PATH}/${id}`, { token }),
  // query: { search, categoryId, page, size, sortBy, sortDir }
  list: (token, query) => cy.apiRequest("GET", PATH, { token, query }),
  inStock: (token) => cy.apiRequest("GET", `${PATH}/in-stock`, { token }),
};
