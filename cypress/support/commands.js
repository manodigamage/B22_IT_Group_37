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
 * Leave token out to send the request as a guest. query: { search: "x", page: 2 } becomes ?search=x&page=2
 */
Cypress.Commands.add("apiRequest", (method, url, { token = null, body, query, headers = {} } = {}) => {
  const allHeaders = { ...headers };
  if (token) allHeaders.Authorization = `Bearer ${token}`;
  return cy.request({
    method,
    url: query ? `${url}?${new URLSearchParams(query)}` : url,
    body,
    headers: allHeaders,
    failOnStatusCode: false,
  });
});

/**
 * Sends the same request several times at the same moment, and yields the answers: [{ status, body }, ...].
 * cy.request sends one after the other, so this sends them from a page of the app. Use it in an API client:
 *   removeAtOnce: (count, token, id) => cy.apiRequestsAtOnce(count, "DELETE", `${PATH}/${id}`, { token }),
 */
Cypress.Commands.add("apiRequestsAtOnce", (count, method, url, { token, body } = {}) => {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const request = { method, headers, body: body && JSON.stringify(body) };

  cy.visit("/admin/login");
  return cy.window().then((win) => {
    const send = () =>
      win.fetch(url, request).then((res) => res.json().then((json) => ({ status: res.status, body: json })));
    return Cypress.Promise.all(Cypress._.times(count, send));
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

// Counts the requests a page is waiting for, so page objects can wait until it has finished loading or saving.
Cypress.on("window:before:load", (win) => {
  const requests = { waiting: 0, lastChange: Date.now() };
  const realFetch = win.fetch;
  win.qaRequests = requests;
  win.fetch = (...args) => {
    requests.waiting += 1;
    const answered = () => {
      requests.waiting -= 1;
      requests.lastChange = Date.now();
    };
    const request = realFetch.apply(win, args);
    request.then(answered, answered);
    return request;
  };
});

/**
 * Waits until the page has finished talking to the server: no request open, and none in the last 150 ms.
 * It goes on as soon as that is true, so it is not a fixed sleep. Without it, a check such as "the list does not
 * include X" could pass on the old rows, before the new ones have arrived.
 */
Cypress.Commands.add("pageIsReady", () => {
  cy.window({ log: false }).should(({ qaRequests }) => {
    const quietFor = Date.now() - qaRequests.lastChange;
    if (qaRequests.waiting > 0 || quietFor < 150) throw new Error("The page is still waiting for the server.");
  });
});

/** Shortcut for cy.get('[data-testid="..."]'). The app puts data-testid on almost every element. */
Cypress.Commands.add("byTestId", (testId, options) => cy.get(`[data-testid="${testId}"]`, options));
