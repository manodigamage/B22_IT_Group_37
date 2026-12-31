/**
 * The rules from the lectures that a script can check (Week 11 and the practical sessions).
 * check-features.js runs them. README.md, "Writing a scenario", explains them with examples.
 */
const esbuild = require("esbuild");

// ---------------------------------------------------------------- scenarios

const ORDER = ["Context", "Action", "Outcome"]; // what Gherkin calls Given, When and Then

/** One scenario checks one behaviour: Given, When and Then once each, in that order. And/But continue a step. */
function orderProblems(steps) {
  const kinds = steps.map((step) => step.keywordType).filter((kind) => ORDER.includes(kind));
  const count = (kind) => kinds.filter((k) => k === kind).length;
  const problems = [];

  if (count("Action") === 0) problems.push("has no When. Say what the user or the system does.");
  if (count("Outcome") === 0) problems.push("has no Then. Say what should happen.");
  if (count("Action") > 1) {
    problems.push(
      "has more than one When, so it checks more than one behaviour. " +
        "Split it, or make the first action set-up in Given."
    );
  } else if (count("Outcome") > 1) {
    problems.push("has more than one Then. Continue with And, or split it if it checks two behaviours.");
  }
  if (count("Context") > 1) problems.push("has more than one Given. Continue with And.");
  if (!problems.length && kinds.some((kind, i) => i > 0 && ORDER.indexOf(kind) < ORDER.indexOf(kinds[i - 1]))) {
    problems.push("has its steps in the wrong order. It must be Given, When, Then.");
  }
  return problems;
}

/** Say what, not how: no clicks, waits, addresses or HTTP in a step, and an outcome you can check. */
function wordingProblem(step, isOutcome) {
  const words = step.text.replace(/"[^"]*"|'[^']*'|<[^>]*>/g, ""); // without "values" and <placeholders>
  const cells = step.dataTable ? step.dataTable.rows.flatMap((row) => row.cells.map((cell) => cell.value)) : [];
  const everything = [step.text, ...cells].join(" ");

  if (/\b(click(s|ed|ing)?|types|typed|typing|(I|to) type|press(es|ed|ing)?|scrolls?|hovers?)\b/i.test(words)) {
    return "says how (clicks and typing). Say what the user does, and move the clicks to a page object.";
  }
  if (/\bwait(s|ed|ing)?\b/i.test(words)) {
    return "waits. Leave that out: waiting belongs in a page object, and never as a fixed time.";
  }
  if (/https?:\/\/|localhost|(^|["'\s])\/(api|admin|client)\b/.test(everything)) {
    return "has an address in it. Name the page, or call an API client from the step.";
  }
  const hasJson = step.docString && /^\s*[{[]/.test(step.docString.content);
  if (hasJson || /\b(GET|POST|PUT|PATCH|DELETE)\b/.test(everything)) {
    return "has HTTP or JSON in it. Say what is requested, and call an API client from the step.";
  }
  if (isOutcome && /\b(correct|correctly|proper|properly|as expected|works?)\b/i.test(words)) {
    return "cannot be checked. Write the exact message or value the user should see.";
  }
  return null;
}

/** Yields { line, message } for one scenario. oldLines: lines that use steps from old_steps.js. */
function scenarioProblems(scenario, oldLines) {
  const at = (line, message) => ({ line, message });
  const problems = orderProblems(scenario.steps).map((text) =>
    at(scenario.location.line, `Scenario "${scenario.name}" ${text}`)
  );
  if (scenario.name.trim().split(/\s+/).length < 3) {
    problems.push(
      at(scenario.location.line, `The title "${scenario.name}" should say the rule: "A valid code reduces the total".`)
    );
  }
  if (oldLines.length) {
    problems.push(
      at(oldLines[0], `Scenario "${scenario.name}" uses ${oldLines.length} old step(s). Write it in business language.`)
    );
  }

  let isOutcome = false;
  for (const step of scenario.steps) {
    if (step.keywordType !== "Conjunction") isOutcome = step.keywordType === "Outcome";
    const text = oldLines.includes(step.location.line) ? null : wordingProblem(step, isOutcome);
    if (text) problems.push(at(step.location.line, `The step "${step.text}" ${text}`));
  }
  return problems;
}

/** More than about six steps usually means more than one behaviour. Only a tip: it never fails the check. */
function lengthTip(scenario) {
  if (scenario.steps.length <= 6) return null;
  return {
    line: scenario.location.line,
    message:
      `Scenario "${scenario.name}" has ${scenario.steps.length} steps. ` +
      "More than about six often means two behaviours.",
  };
}

// ---------------------------------------------------------------- code

const IN_STEP_FILES = [
  [
    /\bcy\s*\.\s*(contains|byTestId)\(|\bcy\s*\.\s*get\(\s*["'`](?!@)/g,
    "Locators belong in a page object, not in a step.",
  ],
  [
    /\bcy\s*\.\s*(request|apiRequest|apiRequestsAtOnce)\(/g,
    "Requests belong in an API client (cypress/support/api), not in a step.",
  ],
  [
    /\bcy\s*\.\s*(visit|visitWithSessions)\(/g,
    'Open pages with AppPage.open("..."), not with an address in a step.',
  ],
];
const IN_ALL_FILES = [
  [
    /\.\s*wait\(\s*\d/g,
    "Never wait a fixed time. Wait for something the user can see, or use cy.pageIsReady().",
  ],
];

/** Yields { line, message } for one file under cypress/support. */
function codeProblems(code, isStepFile) {
  // Comments become spaces, so the line numbers stay right.
  const blank = (text) => text.replace(/[^\n]/g, " ");
  const source = code.replace(/\/\*[\s\S]*?\*\//g, blank).replace(/(^|[^:"'`\\])\/\/.*$/gm, blank);
  const rules = isStepFile ? [...IN_STEP_FILES, ...IN_ALL_FILES] : IN_ALL_FILES;
  return rules.flatMap(([pattern, message]) =>
    [...source.matchAll(pattern)].map((match) => ({
      line: source.slice(0, match.index).split("\n").length,
      message,
    }))
  );
}

/** Two steps with the same code are the same step in different words. Yields { repeated, original } pairs. */
function repeatedSteps(definitions) {
  const isShared = ({ file }) => file.includes("/common/");
  const sharedFirst = [...definitions.filter(isShared), ...definitions.filter((d) => !isShared(d))];
  const byCode = new Map();
  const pairs = [];
  for (const definition of sharedFirst) {
    const code = codeOf(definition.fn);
    if (!code) continue;
    if (byCode.has(code)) pairs.push({ repeated: definition, original: byCode.get(code) });
    else byCode.set(code, definition);
  }
  return pairs;
}

/** The code of a step without spaces and with standard parameter names, so that only what it does counts. */
function codeOf(step) {
  const { code } = esbuild.transformSync(`export default ${step}`, { minify: true });
  return /=>\{\};?\s*$/.test(code) ? "" : code; // an empty step is not a repeated one
}

module.exports = { scenarioProblems, lengthTip, codeProblems, repeatedSteps };
