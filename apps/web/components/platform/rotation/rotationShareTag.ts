import { validateAplRules } from "@/lib/platform/rotation/apl";
import type { RotationAplRule, RotationScenario } from "@/lib/platform/rotation/types";

type SharedRotationTag = { v: 1; spec: string; name: string; scenario: RotationScenario; targetCount?: number; rules: string[]; aplRules?: RotationAplRule[]; sequence: string[] };

/** A saved rotation as one line of text to send to a friend. */
export function encodeShareTag(payload: Omit<SharedRotationTag, "v">) {
  const bytes = new TextEncoder().encode(JSON.stringify({ v: 1, ...payload }));
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return `GLD1.${btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}`;
}

/** Null: damaged, made for another specialization, or naming an ability this one does not have. */
export function readShareTag(value: string, spec: string, abilityIds: string[]): SharedRotationTag | null {
  try {
    const encoded = value.trim().replace(/^GLD1\./i, "").replace(/-/g, "+").replace(/_/g, "/");
    const binary = atob(encoded.padEnd(Math.ceil(encoded.length / 4) * 4, "="));
    const tag = JSON.parse(new TextDecoder().decode(Uint8Array.from(binary, (character) => character.charCodeAt(0)))) as SharedRotationTag;
    const { name, targetCount, rules, sequence, aplRules } = tag;
    const allowed = new Set(abilityIds);
    const valid = tag.v === 1 && tag.spec === spec
      && name.trim().length > 0 && name.length <= 64
      && (targetCount === undefined || (Number.isInteger(targetCount) && targetCount >= 1 && targetCount <= 8))
      && rules.length > 0 && rules.length <= 10 && new Set(rules).size === rules.length
      && sequence.length > 0 && sequence.length <= 32
      && [...rules, ...sequence].every((ability) => allowed.has(ability))
      && (aplRules === undefined || (Array.isArray(aplRules) && validateAplRules(aplRules, abilityIds).valid
        && aplRules.length === rules.length
        && aplRules.every((rule, index) => rule.abilityId === rules[index])));
    return valid ? tag : null;
  } catch { return null; }
}
