/** Categories (Swagger: /api/admin/categories). Every function yields the response; the step checks it. */
import { remember } from "../context";

const PATH = "/api/admin/categories";

export const CategoryApi = {
  // body: { name, parentId } - parentId null makes a main category
  create: (token, body) => cy.apiRequest("POST", PATH, { token, body }).then(remember("category")),
  /** The same request several times at the same moment. Yields all the answers. */
  createAtOnce: (count, token, body) => cy.apiRequestsAtOnce(count, "POST", PATH, { token, body }),
  getById: (token, id) => cy.apiRequest("GET", `${PATH}/${id}`, { token }),
  update: (token, id, body) => cy.apiRequest("PUT", `${PATH}/${id}`, { token, body }),
  remove: (token, id) => cy.apiRequest("DELETE", `${PATH}/${id}`, { token }),
  // query: { search, parentId, page, size, sortBy, sortDir }
  list: (token, query) => cy.apiRequest("GET", PATH, { token, query }),
  // query: { excludeId }
  mainCategories: (token, query) => cy.apiRequest("GET", `${PATH}/main`, { token, query }),
  subCategories: (token) => cy.apiRequest("GET", `${PATH}/sub`, { token }),
};
