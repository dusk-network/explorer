/*
 * JSON as the node wrote it, indented to read: re-spaced as text, never
 * parsed into numbers, so a u64 past 2^53 keeps every digit.
 */

/*
 * An escape, a quote, a bracket, a comma, a colon or a run of white space.
 * Escapes are taken one by one, as a pattern for a whole string overflows
 * the engine's stack on one with millions of them.
 */
const TOKEN = /\\.|"|[{}[\],:]|\s+/g;

/** Nothing but white space before the bracket that closes a container. */
const EMPTY = /\s*[}\]]/y;

/**
 * JSON text two spaces in a level, as `JSON.stringify(value, null, 2)`
 * writes it, with each number and string as the text wrote it. Throws a
 * SyntaxError for what isn't JSON.
 *
 * @param {string} text
 * @returns {string}
 */
export function formatJson(text) {
  JSON.parse(text);

  let depth = 0;
  let empty = false;
  let inString = false;
  const newLine = () => `\n${"  ".repeat(depth)}`;

  return text.replace(TOKEN, (token, at) => {
    if (token === '"') {
      inString = !inString;

      return token;
    }

    if (inString) {
      return token;
    }

    switch (token) {
      case ":":
        return ": ";
      case ",":
        return `,${newLine()}`;
      case "{":
      case "[":
        EMPTY.lastIndex = at + 1;
        empty = EMPTY.test(text);
        depth += empty ? 0 : 1;

        return empty ? token : `${token}${newLine()}`;
      case "}":
      case "]":
        if (empty) {
          empty = false;

          return token;
        }

        depth -= 1;

        return `${newLine()}${token}`;
      default:
        // White space between tokens.
        return "";
    }
  });
}
