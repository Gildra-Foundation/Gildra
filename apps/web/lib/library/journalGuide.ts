/** The Adventure Guide stores Mythic Keystones and Affixes as JournalEncounter
 * entries. Their IDs are shared across languages, unlike their titles. */
export function isKeystoneGuide(record: { type: string; externalId?: number; product?: string }) {
  return record.type === "encounter" && (!record.product || record.product === "wow")
    && (record.externalId === 2869 || record.externalId === 2870);
}
