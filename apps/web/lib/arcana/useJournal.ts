"use client";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { Edition } from "./model";
import { parseJournal, type Journal, type RecordBook } from "./progress";
import { currentOwner, useArcana } from "./store";

type State = { data:Journal; status:"loading"|"ready"|"saving"|"error"|"conflict"|"full" };
const initial:State = {data:{},status:"loading"};
const kind = "character-settings";

// Keep exports and the weekly log in separate documents. Readers in raid guides
// and the dashboard share a revision and a single request for each edition.
function createJournal(owner:string,edition:Edition) {
  let state = initial;
  let revision = 0;
  let generation = 0;
  const listeners = new Set<()=>void>();
  const query = "?character=arcana--"+edition+"--progress&specialization=account";
  const headers = {"X-Arcana-Owner":owner,"Content-Type":"application/json"};
  const name = "arcana-progress-"+edition;
  let channel:BroadcastChannel|undefined;
  function publish(value:State) {
    state = value;
    listeners.forEach(fn=>fn());
  }
  async function load() {
    if (!owner || owner!==currentOwner() || state.status==="saving") return;
    const token = ++generation;
    publish({...state,status:"loading"});
    try {
      const r = await fetch("/api/wow/workspace"+query,{headers,cache:"no-store"});
      if (!r.ok) throw Error();
      const doc = (await r.json()).documents.find((d:{kind:string})=>d.kind===kind);
      if (token!==generation || owner!==currentOwner()) return;
      revision = doc?.revision??0;
      publish({data:parseJournal(doc?.payload??{}),status:"ready"});
    } catch { if(token===generation) publish({...state,status:"error"}); }
  }
  async function save(id:string,change:(book:RecordBook)=>RecordBook|undefined) {
    if (owner!==currentOwner() || state.status!=="ready") return false;
    const next = change(state.data[id]??{});
    const data = {...state.data};
    if (next) data[id] = next;
    else delete data[id];
    if (new TextEncoder().encode(JSON.stringify(data)).length>256*1024) {
      publish({...state,status:"full"});
      return false;
    }
    const previous = state;
    publish({data,status:"saving"});
    try {
      const r = await fetch("/api/wow/workspace/"+kind+query,{
        method:"PUT",headers,body:JSON.stringify({payload:data,expectedRevision:revision,mutationId:crypto.randomUUID()})
      });
      if (r.status===409) {publish({...previous,status:"conflict"});return false;}
      if (!r.ok) throw Error();
      revision = (await r.json()).revision;
      publish({data,status:"ready"});
      channel?.postMessage("refresh");
      return true;
    } catch { publish({...previous,status:"error"});return false; }
  }
  function subscribe(fn:()=>void) {
    listeners.add(fn);
    if (listeners.size===1 && owner) {
      if (typeof BroadcastChannel!=="undefined") {
        channel = new BroadcastChannel(name);
        channel.onmessage = load;
      }
      void load();
    }
    return ()=>{
      listeners.delete(fn);
      if (!listeners.size) {channel?.close();channel=undefined;}
    };
  }
  return {get:()=>state,subscribe,save,load};
}
const stores = new Map<Edition, {owner:string;store:ReturnType<typeof createJournal>}>();
export function useJournal(edition:Edition, enabled=true) {
  const {status} = useArcana();
  const owner = enabled && (status==="ready"||status==="saving") ? currentOwner() : "";
  const store = useMemo(()=>{
    if (!owner) return createJournal("",edition);
    const existing = stores.get(edition);
    if (existing?.owner===owner) return existing.store;
    const store = createJournal(owner,edition);
    stores.set(edition,{owner,store});
    return store;
  },[edition,owner]);
  const state = useSyncExternalStore(store.subscribe,store.get,()=>initial);
  return {...state,save:store.save,reload:store.load};
}
export type JournalView = ReturnType<typeof useJournal>;

export function useWeekClock() {
  const [now,tick] = useState(()=>Date.now());
  useEffect(()=>{
    const refresh = ()=>tick(Date.now());
    const timer = setInterval(refresh,15000);
    window.addEventListener("focus",refresh);
    return ()=>{clearInterval(timer);window.removeEventListener("focus",refresh);};
  },[]);
  return now;
}
