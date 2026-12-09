/**
 * Shared state for ONE scenario. It is reset before every scenario (see hooks.js),
 * so scenarios never depend on each other.
 *
 *   ctx.token       - bearer token used by "When I send ..." API steps (null = Guest)
 *   ctx.uiSessions  - logins to put in the browser before a page opens
 *   ctx.vars        - values saved with "I save the response field ... as ..."
 */
export const ctx = {
  token: null,
  uiSessions: {},
  vars: {},
};

export function resetContext() {
  ctx.token = null;
  ctx.uiSessions = {};
  ctx.vars = {};
}

/** Random lowercase letters, used to keep test data unique between runs. */
export function randomLetters(length) {
  const letters = "abcdefghijklmnopqrstuvwxyz";
  let out = "";
  for (let i = 0; i < length; i++) out += letters[Math.floor(Math.random() * letters.length)];
  return out;
}

/**
 * Replaces placeholders inside step text, URLs and request bodies:
 *   {rand:4}  -> 4 random letters, e.g. "Cat{rand:4}" -> "Catqzme" (7 characters)
 *   {catId}   -> a value saved earlier with "I save the response field ... as "catId""
 * Anything else in braces (for example JSON) is left alone.
 * The same {rand:N} placeholder gets a NEW value every time it is used. To reuse one
 * random name in later steps, save it with: Given I save the text "Cat{rand:4}" as "catName"
 */
export function interpolate(text) {
  if (text === undefined || text === null) return text;
  return String(text)
    .replace(/\{rand:(\d+)\}/g, (_, n) => randomLetters(Number(n)))
    .replace(/\{([A-Za-z_][A-Za-z0-9_]*)\}/g, (match, name) =>
      Object.prototype.hasOwnProperty.call(ctx.vars, name) ? String(ctx.vars[name]) : match
    );
}
