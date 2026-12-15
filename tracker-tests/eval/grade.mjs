// How one evaluation case is scored: the app must suggest exactly the expected problems, in any order.
export function grade(expected, got) {
  const want = [...expected].sort((a, b) => a - b), have = [...got].sort((a, b) => a - b);
  return want.length === have.length && want.every((n, i) => n === have[i]);
}
