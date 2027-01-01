/** A variable yield scales both ends of the interval for the whole batch. */
export function batchQuantity({ quantity, quantityRange }: { quantity: number; quantityRange?: number[] | null }, crafts: number) {
  return (quantityRange?.length ? quantityRange : [quantity]).map(amount => amount * crafts).join("–");
}

export function craftCount(value: string) {
  const count = Number(value);
  return /^\d+(?:\.0+)?$/.test(value) && count >= 1 && count <= 999 ? count : null;
}
