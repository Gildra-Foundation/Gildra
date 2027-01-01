/** The number players search by. An internal record key is never a substitute. */
export function gameIdLabel(id: unknown) {
  return (typeof id === "number" || (typeof id === "string" && /^\d+$/.test(id)))
    && Number.isSafeInteger(Number(id)) && Number(id) > 0 ? `ID ${Number(id)}` : undefined;
}
