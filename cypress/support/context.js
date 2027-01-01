/**
 * What ONE scenario knows. It is reset before every scenario (see hooks.js), so scenarios never depend on
 * each other.
 *
 *   ctx.token       token the API steps send (null = nobody is logged in)
 *   ctx.uiSessions  logins to put in the browser before a page opens
 *   ctx.tag         4 random letters at the end of every name this scenario creates
 *   ctx.names       label in the feature file -> real name in the app
 *   ctx.ids         label in the feature file -> id in the app
 *   ctx.created     what the API clients created, for the clean-up
 *   ctx.adminToken  token for set-up and clean-up. It is not the one the scenario is testing with
 *   ctx.vars        values saved by the old steps
 */
export const ctx = {};

export function resetContext() {
  Object.assign(ctx, {
    token: null,
    uiSessions: {},
    tag: randomFrom("bcdfghjkmnpqrstvwxz", 4), // no vowels, so it can never be a real word
    names: {},
    ids: {},
    created: [],
    adminToken: null,
    vars: {},
  });
}

function randomFrom(letters, length) {
  let out = "";
  for (let i = 0; i < length; i += 1) out += letters[Math.floor(Math.random() * letters.length)];
  return out;
}

/** Random lowercase letters. */
export function randomLetters(length) {
  return randomFrom("abcdefghijklmnopqrstuvwxyz", length);
}

// ---------------------------------------------------------------- names

// The longest name the app accepts (SRS 6.3.2, 6.4.2 and 7.2).
const LONGEST = { category: 10, plant: 25, client: 20 };

/**
 * Names in a feature file are LABELS. A step that creates something asks for a unique real name:
 *   newName("category", "Indoor")  ->  "Indoo qzkw"    (the label, cut to fit, plus this scenario's letters)
 * so two runs never clash. Later steps get the same name back with nameOf("Indoor").
 */
export function newName(kind, label) {
  if (ctx.names[label]) {
    throw new Error(`"${label}" is already used in this scenario. Give the new ${kind} another name.`);
  }
  const start = kind === "client" ? label.replace(/\W/g, "") : label; // usernames: letters, numbers and _ only
  const end = (kind === "client" ? "_" : " ") + ctx.tag;
  const room = LONGEST[kind] - end.length;
  const taken = Object.values(ctx.names);
  let name = start.slice(0, room).trim() + end;
  for (let n = 2; taken.includes(name); n += 1) {
    name = start.slice(0, room - String(n).length).trim() + n + end;
  }
  ctx.names[label] = name;
  return name;
}

/** The real name behind a label. Any other text comes back with its {placeholders} filled in. */
export function nameOf(text) {
  return ctx.names[text] || interpolate(text);
}

/** The id behind a label. A number such as "999999" comes back unchanged. */
export function idOf(label) {
  if (ctx.ids[label]) return ctx.ids[label];
  if (/^\d+$/.test(label)) return label;
  throw new Error(`"${label}" has no id. Create it earlier in the scenario, e.g. with "these plants exist:".`);
}

/**
 * The API clients call this after a create request: .then(remember("plant")).
 * It keeps the new id for idOf() and for the clean-up. A refused request is ignored.
 */
export function remember(kind) {
  return (res) => {
    if (res.status !== 201) return;
    const { id, parentId, name, username } = res.body.data;
    ctx.created.push({ kind, id, parentId });
    const label = Object.keys(ctx.names).find((l) => ctx.names[l] === (name || username));
    if (label) ctx.ids[label] = id;
  };
}

/**
 * Fills in placeholders inside a longer text:
 *   {Indoor}  the real name behind the label Indoor
 *   {tag}     this scenario's 4 letters (searching for them finds only this scenario's data)
 *   {TAG}     the same letters in capitals, to search in another letter case
 *   {rand:4}  4 random letters, new ones every time
 * Anything else in braces is left alone.
 */
export function interpolate(text) {
  if (text === undefined || text === null) return text;
  const known = { tag: ctx.tag, TAG: ctx.tag.toUpperCase(), ...ctx.vars, ...ctx.names };
  return String(text)
    .replace(/\{rand:(\d+)\}/g, (_, n) => randomLetters(Number(n)))
    .replace(/\{([A-Za-z_][\w ]*)\}/g, (match, name) =>
      Object.prototype.hasOwnProperty.call(known, name) ? String(known[name]) : match
    );
}

resetContext();
