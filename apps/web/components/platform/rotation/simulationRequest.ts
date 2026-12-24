import { requestJson, RequestError } from "@/lib/client/request";
import type { RotationSimulationResult } from "@/lib/platform/rotation/types";

export type SimulationProblem = "healer" | "limit" | "busy" | "unavailable" | "network" | "failed";

/** Why a simulation did not come, from the engine's own words. */
export function simulationProblem(reason: unknown): SimulationProblem {
  if (!(reason instanceof RequestError)) return "failed";
  if (!reason.status) return "network";
  const words = (reason.detail || reason.code).toLowerCase();
  if (reason.code === "unsupported_combat_model" || /healer|hps/.test(words)) return "healer";
  if (reason.status === 429) return "limit";
  if (words.includes("busy")) return "busy";
  return /unavailable|503/.test(words) ? "unavailable" : "failed";
}

/** One simulation. A busy or restarting engine is asked again, each time after a longer pause. */
export async function requestSimulation(input: Record<string, unknown>, tries: number, signal?: AbortSignal) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      // The engine has 48 s; a Battle.net character is read before it starts.
      return await requestJson<RotationSimulationResult>("/api/platform/rotation/simulations", { body: input, signal, timeoutMs: 90_000 });
    } catch (reason) {
      const resting = reason instanceof RequestError && (reason.status === 429 || reason.status === 503);
      if (!resting || attempt >= tries) throw reason;
    }
    await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
  }
}
