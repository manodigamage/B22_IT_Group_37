/**
 * Custom Cypress commands shared by the whole group.
 * Use these instead of writing your own login code, so every module logs in the same way.
 */

const LOGIN_URL = {
  admin: "/api/admin/auth/login",
  client: "/api/client/public/auth/login",
};

// The web pages keep their login in localStorage under these keys (admin-auth.js / client-auth.js).
const SESSION_KEY = {
  admin: "qa.admin.session",
  client: "qa.client.session",
};

/**
 * Logs in through the API and yields the full "data" object of the login response
 * (token, expiresAt, user). Fails the test if the login does not succeed.
 *   cy.apiLogin("admin")                       -> default Admin account
 *   cy.apiLogin("client")                      -> default Client account
 *   cy.apiLogin("client", "john_01", "Pass1234") -> any Client account
 */
Cypress.Commands.add("apiLogin", (app, username, password) => {
  const user = username || Cypress.expose(`${app}Username`);
  const pass = password || Cypress.expose(`${app}Password`);
  return cy
    .request({
      method: "POST",
      url: LOGIN_URL[app],
      body: { username: user, password: pass },
      failOnStatusCode: false,
      log: false,
    })
    .then((res) => {
      expect(res.status, `API login as ${user} (${app})`).to.eq(200);
      return res.body.data;
    });
});

/**
 * Sends an API request WITHOUT failing on 4xx/5xx, so tests can assert on error responses.
 * Pass token = null to send the request as a Guest (no Authorization header).
 */
Cypress.Commands.add("apiRequest", (method, url, { token = null, body, headers = {} } = {}) => {
  const allHeaders = { ...headers };
  if (token) allHeaders.Authorization = `Bearer ${token}`;
  return cy.request({
    method,
    url,
    body,
    headers: allHeaders,
    failOnStatusCode: false,
  });
});

/** Builds the object the web pages store in localStorage after a login. */
function toUiSession(loginData) {
  return {
    token: loginData.token,
    expiresAt: loginData.expiresAt,
    username: loginData.user.username,
    fullName: loginData.user.fullName,
  };
}

/**
 * Opens a page with the given logins already in the browser (no typing in the login form).
 *   sessions = { admin: <login data>, client: <login data> }  (either can be missing)
 */
Cypress.Commands.add("visitWithSessions", (path, sessions = {}) => {
  return cy.visit(path, {
    failOnStatusCode: false, // so "Page not found" (404) pages can be tested
    onBeforeLoad(win) {
      Object.entries(sessions).forEach(([app, data]) => {
        win.localStorage.setItem(SESSION_KEY[app], JSON.stringify(toUiSession(data)));
      });
    },
  });
});

/** Shortcut for cy.get('[data-testid="..."]'). The app puts data-testid on almost every element. */
Cypress.Commands.add("byTestId", (testId, options) => cy.get(`[data-testid="${testId}"]`, options));
