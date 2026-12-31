/** Some Russian Skinning records start with a Latin C. Keep source slugs and IDs intact. */
export function professionName(text: string) {
  return text.replace(/C(?=нятие шкур)/giu, (letter) => letter === "C" ? "С" : "с");
}
