"use client";

import { startTransition, useLayoutEffect, useOptimistic, useRef, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasInput, AtlasSelect } from "@gildra/atlas-ui/AtlasField";
import {
  classesForRole, leaderboardRoleOf, leaderboardRoles, leaderboardSearch, parseLeaderboardQuery, realmName,
  type LeaderboardPage, type LeaderboardQuery,
} from "@/lib/games/wow/mplusLeaderboardView";
import shared from "../shared/rankings/rankings.module.css";
import { leaderboardCopy } from "./leaderboardCopy";

// The default board is a cached route. Its first filter mounts a different page,
// so pass edits made during that request to that exact destination, once.
let pendingEdit: { destination: string; value: string; caret: number | null } | null = null;

export function LeaderboardForm({ applied, realms, action, locale, fixedSpec }: {
  applied: LeaderboardQuery; realms: LeaderboardPage["realms"]; action: string; locale: "en" | "ru"; fixedSpec: boolean;
}) {
  const copy = leaderboardCopy[locale];
  const router = useRouter();
  // Keep the entire pending selection while results load. Typing is independent of that navigation.
  const [query, select] = useOptimistic(applied);
  const formRef = useRef<HTMLFormElement>(null);
  const pending = useRef<string | null>(null);
  const destination = (params: LeaderboardQuery) => action + leaderboardSearch(fixedSpec ? { ...params, specId: undefined } : params);
  const current = destination(applied);
  const [draft, setDraft] = useState(() => pendingEdit?.destination === current ? pendingEdit.value : null);
  useLayoutEffect(() => {
    pending.current = null;
    const edit = pendingEdit;
    pendingEdit = null;
    if (edit?.destination !== current) return;
    const input = formRef.current?.elements.namedItem("q");
    if (input instanceof HTMLInputElement && input !== document.activeElement) {
      input.focus({ preventScroll: true });
      input.setSelectionRange(edit.caret, edit.caret);
    }
  }, [current]);

  function editName({ currentTarget }: ChangeEvent<HTMLInputElement>) {
    setDraft(currentTarget.value);
    if (pending.current) pendingEdit = { destination: pending.current, value: currentTarget.value, caret: currentTarget.selectionStart };
  }

  const classes = classesForRole(query.role);
  const specs = classes
    .filter((item) => !query.classId || item.classId === query.classId)
    .flatMap((item) => item.specs)
    .filter((spec) => !query.role || leaderboardRoleOf(spec.theme) === query.role);
  const active = Boolean(query.role || query.classId || (!fixedSpec && query.specId) || query.realm || query.q || draft);

  function apply(form: HTMLFormElement, changed?: string) {
    const fields = new FormData(form);
    if (changed === "role" || changed === "class") fields.delete("spec");
    const next = parseLeaderboardQuery(Object.fromEntries(fields) as Record<string, string>, fixedSpec ? applied.specId : undefined);
    const target = destination(next);
    pendingEdit = null;
    pending.current = target === current ? null : target;
    startTransition(() => {
      select(next);
      setDraft(null);
      router.push(`${target}#list`, { scroll: false });
    });
  }
  function change({ currentTarget }: ChangeEvent<HTMLSelectElement>) {
    if (currentTarget.form) apply(currentTarget.form, currentTarget.name);
  }

  return (
    <form ref={formRef} className={shared.form} action={action} method="get" aria-label={copy.filtersLabel}
      onSubmit={(event) => { event.preventDefault(); apply(event.currentTarget); }}>
      {query.region !== "eu" ? <input type="hidden" name="region" value={query.region} /> : null}
      {!fixedSpec ? (
        <>
          <AtlasSelect aria-label={copy.role} name="role" value={query.role ?? ""} onChange={change}>
            <option value="">{copy.anyRole}</option>
            {leaderboardRoles.map((role) => <option key={role} value={role}>{copy.roles[role]}</option>)}
          </AtlasSelect>
          <AtlasSelect aria-label={copy.class} name="class" value={query.classId ?? ""} onChange={change}>
            <option value="">{copy.anyClass}</option>
            {classes.map((item) => <option key={item.classId} value={item.classId}>{locale === "ru" ? item.classNameRu : item.className}</option>)}
          </AtlasSelect>
          <AtlasSelect aria-label={copy.spec} name="spec" value={query.specId ?? ""} onChange={change}>
            <option value="">{copy.anySpec}</option>
            {specs.map(({ theme }) => <option key={theme.specId} value={theme.specId}>{locale === "ru" ? theme.specNameRu : theme.specName} · {locale === "ru" ? theme.classNameRu : theme.className}</option>)}
          </AtlasSelect>
        </>
      ) : null}
      <AtlasSelect aria-label={copy.realm} name="realm" value={query.realm ?? ""} onChange={change}>
        <option value="">{copy.anyRealm}</option>
        {realms.map((realm) => <option key={realm.slug} value={realm.slug}>{realmName(realm, locale)}</option>)}
      </AtlasSelect>
      <AtlasInput aria-label={copy.search} name="q" type="search" value={draft ?? query.q ?? ""} onChange={editName} placeholder={copy.searchPlaceholder} icon={<Search aria-hidden="true" />} maxLength={40} autoComplete="off" />
      <AtlasButton type="submit">{copy.apply}</AtlasButton>
      {active ? <a className={shared.link} href={`${action}${leaderboardSearch({ region: query.region })}#list`}><X aria-hidden="true" />{copy.reset}</a> : null}
    </form>
  );
}
