#!/usr/bin/env node
/**
 * Static checks for the Cucumber features. Run with:  npm run check
 *
 * Needs neither the app nor the Cypress binary, and finishes in about a second.
 *
 *   a. every .feature under cypress/e2e parses (Gherkin syntax)
 *   b. every step in every scenario (Scenario Outlines expanded) matches EXACTLY ONE
 *      step definition; two definitions with identical expression text also fail
 *   c. tag rules: feature has @M<n> and exactly one of @api/@ui; every scenario has an ID tag
 *      @M<n>-(API|UI)-<n> (cypress/e2e/common and cypress/e2e/examples need neither);
 *      a known bug has both @known-bug and its number, e.g. @BUG-07
 *   d. no @only / @focus left in any feature or scenario
 *   e. the style rules from the lectures (style-rules.js). With --style=warn they are only counted, not
 *      enforced: that is what pre-push uses, so unfinished work can still be pushed.
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const esbuild = require("esbuild");
const { generateMessages } = require("@cucumber/gherkin");
const { SourceMediaType } = require("@cucumber/messages");
const {
  ParameterTypeRegistry,
  ParameterType,
  ExpressionFactory,
} = require("@cucumber/cucumber-expressions");
const { scenarioProblems, lengthTip, codeProblems, repeatedSteps } = require("./style-rules");

const ROOT = path.resolve(__dirname, "..");
const FEATURES_DIR = path.join(ROOT, "cypress", "e2e");
const SUPPORT_DIR = path.join(ROOT, "cypress", "support");
const STEPS_DIR = path.join(SUPPORT_DIR, "step_definitions");
const OLD_STEPS = "cypress/support/step_definitions/common/old_steps.js";
const NOBODYS_TEST_CASES = ["cypress/e2e/common/", "cypress/e2e/examples/"]; // these need no module or ID tags
const STYLE_ONLY_COUNTED = process.argv.includes("--style=warn");

const MODULE_TAG = /^@M\d+$/;
const ID_TAG = /^@M\d+-(API|UI)-\d+$/;
const BUG_TAG = /^@BUG-\d{2}$/;
const FORBIDDEN_TAGS = ["@only", "@focus"];

const errors = [];
const styleProblems = [];
const tips = [];
const fail = (where, message) => errors.push({ where, message });
const style = (where, message) => styleProblems.push({ where, message });

const rel = (file) => path.relative(ROOT, file).split(path.sep).join("/");

function walk(dir, ext) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full, ext));
    else if (entry.name.endsWith(ext)) out.push(full);
  }
  return out.sort();
}

// ---------------------------------------------------------------- step definitions

// Stand-in for @badeball/cypress-cucumber-preprocessor: records definitions instead of
// registering them with Cypress.
const SHIM = `
const reg = (kind) => (expression, fn) => globalThis.__register(kind, expression, fn);
export const Given = reg("Given");
export const When = reg("When");
export const Then = reg("Then");
export const Step = reg("Step");
export const defineParameterType = (def) => globalThis.__defineParameterType(def);
const noop = () => {};
export const Before = noop;
export const After = noop;
export const BeforeStep = noop;
export const AfterStep = noop;
export const BeforeAll = noop;
export const AfterAll = noop;
export const attach = noop;
export const isFeature = () => false;
export const isScenario = () => false;
export const isScenarioOutline = () => false;
export const doesFeatureMatch = () => false;
export class DataTable {}
export default {};
`;

const shimPlugin = {
  name: "preprocessor-shim",
  setup(build) {
    build.onResolve({ filter: /^@badeball\/cypress-cucumber-preprocessor(\/.*)?$/ }, (args) => ({
      path: args.path,
      namespace: "shim",
    }));
    build.onLoad({ filter: /.*/, namespace: "shim" }, () => ({ contents: SHIM, loader: "js" }));
  },
};

async function loadStepDefinitions(registry) {
  const definitions = [];
  const files = walk(STEPS_DIR, ".js");
  for (const file of files) {
    let code;
    try {
      const result = await esbuild.build({
        entryPoints: [file],
        bundle: true,
        write: false,
        platform: "node",
        format: "cjs",
        logLevel: "silent",
        plugins: [shimPlugin],
      });
      code = result.outputFiles[0].text;
    } catch (e) {
      const detail = (e.errors && e.errors[0] && e.errors[0].text) || e.message;
      fail(rel(file), `could not load step file: ${detail}`);
      continue;
    }

    const sandbox = {
      console,
      __register: (kind, expression, fn) => definitions.push({ kind, expression, fn, file: rel(file) }),
      __defineParameterType: (def) => {
        try {
          registry.defineParameterType(
            new ParameterType(
              def.name,
              // The patterns were made in the sandbox, so pass their text, not the RegExp objects.
              [].concat(def.regexp).map((pattern) => pattern.source || pattern),
              Object,
              def.transformer || ((s) => s),
              def.useForSnippets !== false,
              def.preferForRegexpMatch === true
            )
          );
        } catch (e) {
          fail(rel(file), `bad defineParameterType: ${e.message}`);
        }
      },
      // Step files may mention these at load time; they are only *used* inside step bodies.
      Cypress: new Proxy({}, { get: () => () => undefined }),
      cy: new Proxy({}, { get: () => () => undefined }),
      ...Object.fromEntries(["before", "beforeEach", "afterEach", "after"].map((hook) => [hook, () => {}])),
    };
    sandbox.globalThis = sandbox;
    try {
      vm.runInNewContext(code, sandbox, { filename: rel(file) });
    } catch (e) {
      fail(rel(file), `error while loading step file: ${e.message}`);
    }
  }

  // Parameter types must exist before expressions are compiled, so compile in a second pass.
  const factory = new ExpressionFactory(registry);
  const compiled = [];
  for (const def of definitions) {
    try {
      compiled.push({ ...def, text: String(def.expression), compiled: factory.createExpression(def.expression) });
    } catch (e) {
      fail(def.file, `invalid step expression ${JSON.stringify(String(def.expression))}: ${e.message}`);
    }
  }

  // Two definitions with identical text.
  const seen = new Map();
  for (const def of compiled) {
    const first = seen.get(def.text);
    if (first) {
      fail(
        def.file,
        `duplicate step definition ${JSON.stringify(def.text)} (also defined in ${first.file})`
      );
    } else {
      seen.set(def.text, def);
    }
  }
  return compiled;
}

// ---------------------------------------------------------------- features

function parseFeature(file) {
  const uri = rel(file);
  const data = fs.readFileSync(file, "utf8");
  let n = 0;
  const messages = generateMessages(data, uri, SourceMediaType.TEXT_X_CUCUMBER_GHERKIN_PLAIN, {
    includeSource: false,
    includeGherkinDocument: true,
    includePickles: true,
    newId: () => String(++n),
  });
  const doc = messages.find((m) => m.gherkinDocument);
  const pickles = messages.filter((m) => m.pickle).map((m) => m.pickle);
  const parseErrors = messages.filter((m) => m.parseError).map((m) => m.parseError.message);
  return { uri, gherkinDocument: doc && doc.gherkinDocument, pickles, parseErrors };
}

function scenariosOf(feature) {
  const out = [];
  for (const child of feature.children) {
    if (child.scenario) out.push(child.scenario);
    if (child.rule) {
      for (const rc of child.rule.children) if (rc.scenario) out.push(rc.scenario);
    }
  }
  return out;
}

function checkTags(uri, feature) {
  const isCommon = NOBODYS_TEST_CASES.some((dir) => uri.startsWith(dir));
  const featureTags = feature.tags.map((t) => t.name);

  if (!isCommon && !featureTags.some((t) => MODULE_TAG.test(t))) {
    fail(uri, `Feature "${feature.name}" has no module tag like @M1`);
  }
  const apiUi = featureTags.filter((t) => t === "@api" || t === "@ui");
  if (apiUi.length !== 1) {
    fail(
      uri,
      `Feature "${feature.name}" must have exactly one of @api / @ui (found ${
        apiUi.length ? apiUi.join(" ") : "none"
      })`
    );
  }
  for (const tag of featureTags.filter((t) => FORBIDDEN_TAGS.includes(t))) {
    fail(uri, `Feature "${feature.name}" has ${tag} - remove it before committing`);
  }

  const containers = [];
  for (const child of feature.children) {
    if (child.rule) containers.push(...child.rule.tags.map((t) => ({ t, label: `Rule "${child.rule.name}"` })));
  }
  for (const c of containers) {
    if (FORBIDDEN_TAGS.includes(c.t.name)) fail(uri, `${c.label} has ${c.t.name} - remove it before committing`);
  }

  for (const sc of scenariosOf(feature)) {
    const tags = sc.tags.map((t) => t.name);
    const where = `${uri}:${sc.location.line}`;
    if (!isCommon && !tags.some((t) => ID_TAG.test(t))) {
      fail(where, `Scenario "${sc.name}" has no test case ID tag like @M1-API-01 / @M1-UI-01`);
    }
    for (const tag of tags.filter((t) => FORBIDDEN_TAGS.includes(t))) {
      fail(where, `Scenario "${sc.name}" has ${tag} - remove it before committing`);
    }
    const bugTags = tags.filter((t) => /^@bug/i.test(t));
    for (const tag of bugTags.filter((t) => !BUG_TAG.test(t))) {
      fail(where, `Scenario "${sc.name}" has ${tag} - write it like @BUG-07, with the number from the bug report`);
    }
    if (bugTags.length > 0 !== tags.includes("@known-bug")) {
      fail(where, `Scenario "${sc.name}" needs both tags for a known bug: @known-bug and its number, e.g. @BUG-07`);
    }
    for (const ex of sc.examples || []) {
      for (const tag of ex.tags.map((t) => t.name).filter((t) => FORBIDDEN_TAGS.includes(t))) {
        fail(`${uri}:${ex.location.line}`, `Examples of "${sc.name}" has ${tag} - remove it before committing`);
      }
    }
  }
}

function checkSteps(uri, pickles, definitions, lineOf) {
  const reported = new Set();
  const oldLines = {}; // scenario id -> lines with a step from old_steps.js
  for (const pickle of pickles) {
    for (const step of pickle.steps) {
      const line = lineOf.get(step.astNodeIds[0]);
      const matches = definitions.filter((d) => d.compiled.match(step.text));
      if (matches.length === 1) {
        if (matches[0].file === OLD_STEPS) (oldLines[pickle.astNodeIds[0]] ||= new Set()).add(line);
        continue;
      }
      const key = `${pickle.name}|${step.text}|${matches.length}`;
      if (reported.has(key)) continue;
      reported.add(key);
      const where = `${uri}:${line}`;
      if (matches.length === 0) {
        fail(where, `undefined step in scenario "${pickle.name}": ${step.text}`);
      } else {
        fail(
          where,
          `ambiguous step in scenario "${pickle.name}": ${step.text}\n` +
            matches.map((m) => `      - ${m.text}  (${m.file})`).join("\n")
        );
      }
    }
  }
  return oldLines;
}

function checkStyle(uri, feature, oldLines) {
  for (const { background } of feature.children) {
    if (background && background.steps.some((step) => ["Action", "Outcome"].includes(step.keywordType))) {
      style(`${uri}:${background.location.line}`, "Background is for Given steps only.");
    }
  }
  for (const scenario of scenariosOf(feature)) {
    scenarioProblems(scenario, [...(oldLines[scenario.id] || [])]).forEach(({ line, message }) =>
      style(`${uri}:${line}`, message)
    );
    const tip = lengthTip(scenario);
    if (tip) tips.push({ where: `${uri}:${tip.line}`, message: tip.message });
  }
}

function checkCode(definitions) {
  for (const file of walk(SUPPORT_DIR, ".js").filter((f) => rel(f) !== OLD_STEPS)) {
    codeProblems(fs.readFileSync(file, "utf8"), file.startsWith(STEPS_DIR)).forEach(({ line, message }) =>
      style(`${rel(file)}:${line}`, message)
    );
  }
  repeatedSteps(definitions.filter((d) => d.file !== OLD_STEPS)).forEach(({ repeated, original }) =>
    style(repeated.file, `"${repeated.text}" does the same as "${original.text}" (${original.file}). Use that step.`)
  );
}

function stepLines(feature) {
  const map = new Map();
  const visit = (steps) => steps.forEach((s) => map.set(s.id, s.location.line));
  for (const child of feature.children) {
    if (child.background) visit(child.background.steps);
    if (child.scenario) visit(child.scenario.steps);
    if (child.rule) {
      for (const rc of child.rule.children) {
        if (rc.background) visit(rc.background.steps);
        if (rc.scenario) visit(rc.scenario.steps);
      }
    }
  }
  return map;
}

// ---------------------------------------------------------------- main

async function main() {
  const started = Date.now();
  const featureFiles = walk(FEATURES_DIR, ".feature");
  if (featureFiles.length === 0) fail("cypress/e2e", "no .feature files found");

  const registry = new ParameterTypeRegistry();
  const definitions = await loadStepDefinitions(registry);
  checkCode(definitions);

  let scenarioCount = 0;
  for (const file of featureFiles) {
    const { uri, gherkinDocument, pickles, parseErrors } = parseFeature(file);
    if (parseErrors.length) {
      // The parser reports a cascade of follow-up errors; the first one is the real cause.
      fail(uri, `syntax error: ${parseErrors[0]}`);
      continue;
    }
    const feature = gherkinDocument && gherkinDocument.feature;
    if (!feature) {
      fail(uri, "file contains no Feature");
      continue;
    }
    scenarioCount += pickles.length;
    checkTags(uri, feature);
    const oldLines = checkSteps(uri, pickles, definitions, stepLines(feature));
    checkStyle(uri, feature, oldLines);
  }

  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  const print = (list, mark) => list.forEach((p) => console.error(`  ${mark} ${p.where}\n    ${p.message}\n`));

  if (errors.length) {
    console.error(`\ncheck-features: ${errors.length} problem(s) found\n`);
    print(errors, "✖");
  }
  if (styleProblems.length && STYLE_ONLY_COUNTED) {
    console.error(
      `\ncheck-features: ${styleProblems.length} style problem(s). They don't stop the push, but the pull request ` +
        "will show them. See the list with `npm run check`.\n"
    );
  } else if (styleProblems.length) {
    console.error(`\ncheck-features: ${styleProblems.length} style problem(s) (README.md, "Writing a scenario")\n`);
    print(styleProblems, "✖");
  }
  if (tips.length && !STYLE_ONLY_COUNTED) {
    console.error(`\ncheck-features: ${tips.length} tip(s), nothing you must fix\n`);
    print(tips, "·");
  }

  if (errors.length || (styleProblems.length && !STYLE_ONLY_COUNTED)) {
    console.error("Fix the problems above, then run `npm run check` again.");
    process.exit(1);
  }
  console.log(
    `check-features: OK - ${featureFiles.length} feature file(s), ${scenarioCount} scenario(s), ` +
      `${definitions.length} step definition(s) checked in ${seconds}s`
  );
}

main().catch((e) => {
  console.error("check-features crashed:", e);
  process.exit(2);
});
