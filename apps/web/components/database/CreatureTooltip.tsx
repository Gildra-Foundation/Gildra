import type { Lang } from "@/lib/i18n";
import { libraryRecordPath } from "@/lib/library/recordPath";
import { verifiedMediaURL } from "./TooltipRelations";
import { tooltipContentCopy } from "./tooltipContentCopy";
import { lootKindLabel } from "./tooltipNames";
import { formatGameNumber, rows, type Block } from "./tooltipText";

export function CreatureInfo({ block, product, lang }: { block: Block; product: string; lang: Lang }) {
  const copy = tooltipContentCopy[lang];
  const roles = rows(block.roles);
  const locations = rows(block.locations);
  const lootTables = rows(block.loot_tables);
  return <div className="db-tooltip-creature-info">
    {String(block.creature_type ?? "") ? <div>{copy.type}: {String(block.creature_type)}</div> : null}
    {String(block.creature_family ?? "") ? <div>{copy.family}: {String(block.creature_family)}</div> : null}
    {roles.length ? <div>{copy.roles}: {roles.map((role) => String(role.role)).join(", ")}</div> : null}
    {locations.length ? <div className="db-tooltip-related"><b>{copy.location}:</b>{locations.map((location, index) => <span key={`${String(location.ui_map_id)}-${index}`}>{copy.map} {String(location.ui_map_id || location.map_id || "—")}: {Number(location.x).toFixed(1)}, {Number(location.y).toFixed(1)}</span>)}</div> : null}
    {lootTables.length ? <LootTables product={product} tables={lootTables} lang={lang} /> : null}
  </div>;
}

function LootTables({ tables, product, lang }: { tables: Block[]; product: string; lang: Lang }) {
  const copy = tooltipContentCopy[lang];
  return <div className="db-tooltip-loot-tables"><b>{copy.loot}</b>{tables.map((table) => {
    const entries = rows(table.entries);
    const kind = String(table.kind ?? "other");
    return <section key={String(table.id)}>
      <header><span>{lootKindLabel(kind, lang)}</span>{Number(table.difficulty_id ?? 0) > 0 ? <small>{copy.difficulty} {String(table.difficulty_id)}</small> : null}</header>
      {entries.map((entry) => {
        const icon = verifiedMediaURL(String(entry.icon_url ?? ""));
        const chance = entry.chance_percent === null || entry.chance_percent === undefined ? "" : `${formatGameNumber(Number(entry.chance_percent))}%`;
        const hasQuantity = entry.min_quantity !== null && entry.min_quantity !== undefined && entry.max_quantity !== null && entry.max_quantity !== undefined;
        const min = hasQuantity ? Number(entry.min_quantity) : 0;
        const max = hasQuantity ? Number(entry.max_quantity) : 0;
        const quantity = !hasQuantity || (min === 1 && max === 1) ? "" : min === max ? ` ×${min}` : ` ×${min}–${max}`;
        const content = <>{icon ? <img src={icon} alt="" loading="lazy" /> : <span className="db-loot-icon-fallback" aria-hidden="true">◇</span>}<span><strong>{String(entry.name || `Item #${String(entry.item_external_id)}`)}{quantity}</strong><small>{chance || copy.dropChanceUnknown}</small></span></>;
        return entry.item_entity_id ? <a key={`${String(table.id)}-${String(entry.index)}`} href={libraryRecordPath(lang, "item", String(entry.item_entity_id), String(entry.item_external_id), product)}>{content}</a> : <span className="db-tooltip-loot-unresolved" key={`${String(table.id)}-${String(entry.index)}`}>{content}</span>;
      })}
    </section>;
  })}</div>;
}
