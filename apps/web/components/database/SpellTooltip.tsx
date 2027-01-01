import type { Lang } from "@/lib/i18n";
import { libraryRecordPath } from "@/lib/library/recordPath";
import { verifiedMediaURL } from "./TooltipRelations";
import { tooltipContentCopy } from "./tooltipContentCopy";
import { specializationName, spellTalentRelationLabel, talentRelationLabel } from "./tooltipNames";
import { formatDuration, formatGameNumber, rows, type Block } from "./tooltipText";

export function SpellEffects({ entries, product, lang }: { entries: Block[]; product: string; lang: Lang }) {
  const copy = tooltipContentCopy[lang];
  const meaningful = entries.filter((effect) => Number(effect.base_points ?? 0) !== 0 || Number(effect.coefficient ?? 0) !== 0 || Number(effect.attack_power_coefficient ?? 0) !== 0 || Number(effect.amplitude_ms ?? 0) > 0 || Number(effect.chain_targets ?? 0) > 0 || Number((effect.attributes as Block | undefined)?.trigger_spell_id ?? 0) > 0);
  if (!meaningful.length) return null;
  return <div className="db-tooltip-spell-effects"><b>{copy.effectParameters}</b>{meaningful.map((effect, index) => {
    const attributes = (effect.attributes ?? {}) as Block;
    const trigger = Number(attributes.trigger_spell_id);
    const link = attributes.trigger_entity_id && trigger > 0
      ? libraryRecordPath(lang, "spell", String(attributes.trigger_entity_id), String(attributes.trigger_slug || trigger), product)
      : undefined;
    return <div key={`${String(effect.index)}-${String(effect.difficulty_id)}-${index}`}>
      <span>#{String(Number(effect.index ?? 0) + 1)}</span>
      {Number(effect.base_points ?? 0) !== 0 ? <span>{copy.base} {formatGameNumber(Number(effect.base_points))}</span> : null}
      {Number(effect.coefficient ?? 0) !== 0 ? <span>SP ×{formatGameNumber(Number(effect.coefficient))}</span> : null}
      {Number(effect.attack_power_coefficient ?? 0) !== 0 ? <span>AP ×{formatGameNumber(Number(effect.attack_power_coefficient))}</span> : null}
      {Number(effect.amplitude_ms ?? 0) > 0 ? <span>{copy.period} {formatDuration(Number(effect.amplitude_ms), lang)}</span> : null}
      {Number(effect.chain_targets ?? 0) > 0 ? <span>{copy.targets} {String(effect.chain_targets)}</span> : null}
      {trigger > 0 && (link
        ? <a href={link} className="db-tooltip-inline-ability" title={String(attributes.trigger_name ?? "")}>{copy.triggersSpell} {trigger}</a>
        : <span>{copy.triggersSpell} {trigger}</span>)}
    </div>;
  })}</div>;
}

export function SpellTalents({ entries, lang }: { entries: Block[]; lang: Lang }) {
  const unique = Array.from(new Map(entries.filter((entry) => String(entry.name ?? "")).map((entry) => [String(entry.talent_id), entry])).values());
  if (!unique.length) return null;
  return <div className="db-tooltip-talent-link"><b>{tooltipContentCopy[lang].relatedTalents}</b><span className="db-tooltip-related-inline">{unique.map((entry) => {
    const icon = verifiedMediaURL(String(entry.icon_url ?? ""));
    const relation = spellTalentRelationLabel(String(entry.relationship ?? ""), lang);
    return <span className="db-tooltip-owner-badge" key={String(entry.talent_id)}>{icon ? <img src={icon} alt="" loading="lazy" /> : null}<span>{String(entry.name)}{relation ? ` (${relation})` : ""}</span></span>;
  })}</span></div>;
}

export function TalentSpells({ entries, product, lang }: { entries: Block[]; product: string; lang: Lang }) {
  if (!entries.length) return null;
  return <div className="db-tooltip-talent-spells"><b>{tooltipContentCopy[lang].relatedSpellsAndEffects}</b>{entries.map((entry) => {
    const relation = String(entry.relationship ?? "grants");
    const icon = verifiedMediaURL(String(entry.icon_url ?? ""));
    const effects = rows(entry.effects);
    return <div className="db-tooltip-talent-spell" key={`${relation}-${String(entry.entity_id)}`}>
      <a className="db-tooltip-owner-badge" href={libraryRecordPath(lang, "spell", String(entry.entity_id ?? ""), String(entry.external_id ?? "spell"), product)}>
        {icon ? <img src={icon} alt="" loading="lazy" /> : null}<span>{talentRelationLabel(relation, lang)}: {String(entry.name || `Spell #${String(entry.external_id)}`)}</span>
      </a>
      <SpellEffects entries={effects} product={product} lang={lang} />
    </div>;
  })}</div>;
}

export function TalentInfo({ block, lang }: { block: Block; lang: Lang }) {
  const copy = tooltipContentCopy[lang];
  const appearances = rows(block.appearances);
  const specs = Array.from(new Set(appearances.map((appearance) => specializationName(Number(appearance.spec_id ?? 0), lang)).filter(Boolean)));
  const ranks = Number(block.max_ranks ?? 1);
  const talentType = String(block.talent_type ?? "");
  const requiredLevel = Number(block.level_required ?? 0);
  const playerCondition = Number(block.player_condition_id ?? 0);
  const overridesSpell = Number(block.overrides_spell_id ?? 0);
  return <div className="db-tooltip-talent-info">
    <div>{talentType === "pvp" ? copy.pvpTalent : talentType === "active" ? copy.activeAbility : copy.passiveEffect}</div>
    {ranks > 1 ? <div>{copy.maximumRank}: {ranks}</div> : null}
    {specs.length ? <div>{copy.specializations}: {specs.join(", ")}</div> : null}
    {requiredLevel > 0 ? <div>{copy.requiresLevel2}: {requiredLevel}</div> : null}
    {overridesSpell > 0 ? <div>{copy.replacesSpell}: ID {overridesSpell}</div> : null}
    {playerCondition > 0 ? <div className="db-tooltip-muted">PlayerCondition ID {playerCondition}</div> : null}
  </div>;
}
