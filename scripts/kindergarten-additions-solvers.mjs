// Prompt-derived checks for the MAIS-authored Kindergarten additions.
// These functions see only the English prompt and options a student sees. They
// never read the stored answer, accepted answers or explanation.

export const kindergartenAdditionsPackageId = "mais-kindergarten-practice-additions-v1";

const list = (text) => text.split(",").map(Number);
const isNumber = (value) => (option) => /^\d+$/.test(option) && Number(option) === value;
const pairOf = (option) => /^(\d+) and (\d+)$/.exec(option)?.slice(1).map(Number) ?? null;
const sumOf = (option) => {
  const [, left, right, total] = /^(\d+) \+ (\d+) = (\d+)$/.exec(option)?.map(Number) ?? [];
  return total === undefined ? null : { left, right, total };
};

/** Each rule turns a prompt into a test that an option must pass to be correct. */
const rules = [
  [/^(?:Count by ones|Start at (\d+) and count on): ([\d, ]+)\. What number comes next\?$/, ([start, said]) => {
    const numbers = list(said);
    if (start !== undefined && Number(start) !== numbers[0]) return null;
    if (numbers.some((value, index) => index > 0 && value !== numbers[index - 1] + 1)) return null;
    return isNumber(numbers.at(-1) + 1);
  }],
  [/^You count by ones all the way to (\d+)\. What number comes next\?$/, ([last]) => isNumber(Number(last) + 1)],
  [/^You count by tens from (\d+) to (\d+)\. Which of these numbers do you say\?$/, ([from, to]) => {
    const said = [];
    for (let value = Number(from); value <= Number(to); value += 10) said.push(String(value));
    return (option) => said.includes(option);
  }],
  [/^\w+ counts ([\d, ]+)\. Which number did \w+ skip\?$/, ([said]) => {
    const numbers = list(said);
    const skipped = [];
    for (let value = numbers[0]; value <= numbers.at(-1); value += 1) if (!numbers.includes(value)) skipped.push(value);
    return skipped.length === 1 ? isNumber(skipped[0]) : null;
  }],
  [/^You say (\d+)\. Then you say the next (\d+) numbers\. What is the last number you say\?$/, ([start, more]) => {
    let value = Number(start);
    for (let step = 0; step < Number(more); step += 1) value += 1;
    return isNumber(value);
  }],
  [/^What is (\d+) take away (\d+)\?$/, ([whole, part]) => isNumber(whole - part)],
  [/^(\d+) (\w+) are (?:in|on) a \w+\. (\d+) \2 (?:swim away|get off)\. How many \2 are (?:left|still on the \w+)\?$/, ([whole, , part]) => isNumber(whole - part)],
  [/^\w+ holds up (\d+) fingers\. How many more fingers make (\d+)\?$/, ([part, whole]) => isNumber(whole - part)],
  [/^Which two numbers make (\d+) when you put them together\?$/, ([whole]) => (option) => {
    const pair = pairOf(option);
    return pair !== null && pair[0] + pair[1] === Number(whole);
  }],
  [/^(\d+) and (\d+) make (\d+)\. Which is another way to make (\d+)\?$/, ([first, second, made, whole]) => {
    if (Number(first) + Number(second) !== Number(made) || made !== whole) return null;
    return (option) => {
      const pair = pairOf(option);
      return pair !== null && pair[0] + pair[1] === Number(whole) && !pair.includes(Number(first));
    };
  }],
  [/^There are (\d+) red (\w+) and (\d+) blue \2\. Which number sentence tells how many \2 there are in all\?$/, ([red, , blue]) => (option) => {
    const sum = sumOf(option);
    return sum !== null && sum.left + sum.right === sum.total &&
      [sum.left, sum.right].sort().join() === [Number(red), Number(blue)].sort().join();
  }],
  [/^You have (\d+) (\w+)\. You get (\d+) more \2\. How many \2 do you have now\?$/, ([have, , more]) => isNumber(Number(have) + Number(more))],
  [/^(\d+) is (\d+) and how many more\?$/, ([whole, part]) => isNumber(whole - part)],
  [/^Which number is (\d+) and (\d+) more\?$/, ([part, more]) => isNumber(Number(part) + Number(more))],
  [/^An egg box holds (\d+) eggs\. You have (\d+) eggs and you fill the box\. How many eggs do not fit in the box\?$/, ([box, eggs]) => isNumber(eggs - box)],
  [/^A full ten-frame has (\d+) counters\. There are (\d+) more counters next to it\. How many counters are there in all\?$/, ([frame, more]) =>
    Number(frame) === 10 ? isNumber(10 + Number(more)) : null],
  [/^Which number sentence is true\?$/, () => (option) => {
    const [, total, left, right] = /^(\d+) = (\d+) \+ (\d+)$/.exec(option)?.map(Number) ?? [];
    return right !== undefined && total === left + right;
  }]
];

/** The options that are correct for this prompt, or null when no single rule reads it. */
export function solveKindergartenAddition(prompt, options) {
  const tests = rules.flatMap(([pattern, build]) => {
    const match = pattern.exec(prompt);
    return match ? [build(match.slice(1))] : [];
  });
  if (tests.length !== 1 || tests[0] === null) return null;
  return options.filter(tests[0]);
}
