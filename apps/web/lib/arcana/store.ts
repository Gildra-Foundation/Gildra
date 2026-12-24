"use client";
import { useSyncExternalStore } from "react";
import { RequestError } from "@/lib/client/request";
import { readDocument, saveDocument } from "./workspace";
import { emptyAccount, readAccount, serializeAccount, type Account } from "./model";

type State = { account: Account; status: "idle" | "loading" | "ready" | "saving" | "error" | "guest"; error?: string };
const initial: State = { account: emptyAccount, status: "idle" };
let state = initial;
let revision = 0;
let epoch = 0;
let owner = "";
const listeners = new Set<() => void>();
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
function publish(next: State) {
  state = next;
  listeners.forEach(fn => fn());
}
export function useArcana() {
  return useSyncExternalStore(subscribe, () => state, () => initial);
}

// Reserved scope, isolated by the workspace service's verified Battle.net subject.
const scope = "?character=arcana--account--settings&specialization=account";
export async function connectAccount(key: string, force = false) {
  if (!force && owner === key && state.status !== "idle") return;
  if (state.status === "saving" && owner === key) return;
  owner = key;
  const generation = ++epoch;
  if (!key) return publish({ ...initial, status: "guest" });
  publish({ ...initial, status: "loading" });
  try {
    const doc = await readDocument(scope, key);
    if (generation !== epoch) return;
    revision = doc?.revision ?? 0;
    publish({ account: doc ? readAccount(doc.payload) : emptyAccount, status: "ready" });
  } catch {
    if (generation === epoch) publish({ ...initial, status: "error" });
  }
}
export function reloadAccount() { return connectAccount(owner, true); }

export async function updateAccount(change: (a: Account) => Account) {
  if (state.status !== "ready") return false;
  const generation = epoch;
  publish({account:state.account, status:"saving"});
  try {
    const account = change(state.account);
    const saved = await saveDocument(scope, owner, serializeAccount(account), revision);
    if (generation !== epoch) return false;
    revision = saved;
    publish({account,status:"ready"});
    if (typeof BroadcastChannel !== "undefined") {
      const channel = new BroadcastChannel("arcana");
      channel.postMessage("refresh");
      channel.close();
    }
    return true;
  } catch (e) {
    const error = e instanceof RequestError ? e.status === 409 ? "conflict" : "save" : e instanceof Error ? e.message : "save";
    if (generation === epoch) publish({ ...state, status:"ready", error });
    return false;
  }
}

// An opaque account guard for additional workspace documents, never an access token.
export function currentOwner() { return owner; }
