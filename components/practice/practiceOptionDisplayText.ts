const mathLikeOptionPattern = /(?:\\[a-zA-Z]+|[\d=+\-*/^<>()[\]{}])/;
// Case carries meaning in these: "Sin" is not a function name and "Ft" is not a unit.
const caseSensitiveWords = new Set(["sin", "cos", "tan", "sec", "csc", "cot", "log", "ln", "ft", "mi", "cm", "mm", "km", "kg", "ml"]);

/**
 * True when the option opens with an ordinary word. A lone letter is a variable
 * ("x", "i", "r²", "z − w") unless it is the article in "a circle", and a word
 * running straight into a symbol is a product of variables ("arⁿ", "rθ").
 */
function startsWithOrdinaryWord(value: string) {
  const word = value.match(/^[A-Za-z]+(?:['’][A-Za-z]+)?(?=$|[\s.,;:!?…])/)?.[0];
  if (!word || caseSensitiveWords.has(word)) return false;
  return word.length > 1 || /^a [A-Za-z]{2,}/.test(value);
}

export function formatPracticeOptionDisplayText(value: string) {
  if (!value || mathLikeOptionPattern.test(value) || !startsWithOrdinaryWord(value)) return value;

  return `${value[0].toUpperCase()}${value.slice(1)}`;
}
