/** Registering, logging in and logging out (Swagger: the auth endpoints and /api/client/me). */
import { remember } from "../context";

const REGISTER = "/api/client/public/auth/register";

export const AccountApi = {
  // body: { username, password }
  logInToAdminApp: (body) => cy.apiRequest("POST", "/api/admin/auth/login", { body }),
  logInToClientApp: (body) => cy.apiRequest("POST", "/api/client/public/auth/login", { body }),
  logOutOfAdminApp: (token) => cy.apiRequest("POST", "/api/admin/auth/logout", { token }),
  logOutOfClientApp: (token) => cy.apiRequest("POST", "/api/client/auth/logout", { token }),
  whoAmI: (token) => cy.apiRequest("GET", "/api/client/me", { token }),

  // body: { fullName, email, username, password, confirmPassword }
  register: (body) => cy.apiRequest("POST", REGISTER, { body }).then(remember("client")),

  /** The same request, with the header the Register page sends. Accounts for test data are made this way. */
  registerLikeThePage: (body) =>
    cy
      .apiRequest("POST", REGISTER, { body, headers: { "X-Requested-With": "XMLHttpRequest" } })
      .then(remember("client")),
};
