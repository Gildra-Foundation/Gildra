/** Native number fields also submit integers as 0001, 1.0 or 1e0. */
export function filterNumber(value?: string) {
  if (!value || !/^(?:\d+|\d*\.\d+)(?:e[+-]?\d+)?$/i.test(value)) return;
  const number = Number(value);
  return Number.isInteger(number) && number >= 1 && number <= 999 ? number : undefined;
}
