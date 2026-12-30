import Link from "next/link";
import { ResilientImage } from "@/components/media/ResilientImage";
import { formatNumber } from "@/lib/format";
import { wowIconUrl } from "@/lib/games/wow/assets";
import { formatQuestText } from "@/lib/gameText";
import type { Lang } from "@/lib/i18n";
import { libraryRecordPath } from "@/lib/library/recordPath";
import { verifiedMediaURL } from "./TooltipRelations";
import { tooltipContentCopy } from "./tooltipContentCopy";
import { questRewardTypeLabel } from "./tooltipNames";
import { formatMoney, rows, type Block } from "./tooltipText";

export function QuestInfo({ block, wow, product, lang }: { block: Block; wow: boolean; product: string; lang: Lang }) {
  const objectives = rows(block.objectives).filter((objective) => String(objective.description || (objective.target as Block | null)?.name || "").trim());
  const lines = rows(block.quest_lines).filter((line) => line.name);
  const locations = rows(block.locations);
  const rewards = rows(block.rewards);
  const requirements = (block.requirements ?? {}) as Block;
  const copy = tooltipContentCopy[lang];
  const target = (value: unknown, label?: string) => {
    const record = (value ?? {}) as Block;
    const name = label || String(record.name || "");
    return record.entity_id && record.entity_type && name
      ? <Link href={libraryRecordPath(lang, String(record.entity_type), String(record.entity_id), String(record.slug || record.external_id), product)}>{name}</Link>
      : name;
  };
  const neighbours = (value: unknown) => rows(value).filter((entry) => (entry.target as Block | null)?.name);
  const names = (value: unknown) => Array.isArray(value) ? value.filter(Boolean).join(", ") : "";
  return <div className="db-tooltip-quest-info">
    {String(block.bullet_text ?? "") ? <div>{formatQuestText(String(block.bullet_text), lang)}</div> : null}
    {objectives.length ? <div className="db-tooltip-related"><b>{copy.objectives}:</b>{objectives.map((objective) => {
      const label = String(objective.description || (objective.target as Block | null)?.name || "");
      return <span key={String(objective.id)}>• {target(objective.target, formatQuestText(label, lang))}{Number(objective.amount ?? 0) > 1 ? ` ×${String(objective.amount)}` : ""}</span>;
    })}</div> : null}
    {locations.length ? <div className="db-tooltip-related"><b>{copy.location}:</b>{locations.map((location) => <span key={String(location.entity_id)}>{target(location)}</span>)}</div> : null}
    {lines.map((line) => <div key={String(line.id)} className="db-tooltip-related">
      <b>{copy.questLine}: {String(line.name)}</b>
      {neighbours(line.previous).map((entry) => <span key={`previous-${String(entry.quest_id)}`}>{copy.previousInStory}: {target(entry.target)}</span>)}
      {neighbours(line.next).map((entry) => <span key={`next-${String(entry.quest_id)}`}>{copy.nextInStory}: {target(entry.target)}</span>)}
    </div>)}
    {Number(requirements.min_level) > 0 ? <div>{copy.requiresLevel} {String(requirements.min_level)}{Number(requirements.max_level) === Number(requirements.min_level) ? "" : Number(requirements.max_level) > Number(requirements.min_level) ? `–${String(requirements.max_level)}` : "+"}</div> : null}
    {names(requirements.classes) ? <div>{copy.classes}: {names(requirements.classes)}</div> : null}
    {names(requirements.races) ? <div>{copy.races}: {names(requirements.races)}</div> : null}
    {requirements.breadcrumb ? <div>{copy.breadcrumbQuest}: {target(requirements.breadcrumb)}</div> : null}
    {requirements.start_item ? <div>{copy.startsWithItem}: {target(requirements.start_item)}</div> : null}
    {rewards.length ? <QuestRewards product={product} rewards={rewards} wow={wow} lang={lang} /> : null}
  </div>;
}

/** Icon of a reward: its cached picture, else the game's file of its icon name; the marker when neither loads. */
function RewardIcon({ reward, wow }: { reward: Block; wow: boolean }) {
  const icon = verifiedMediaURL(String(reward.icon_url ?? "")) || (wow ? wowIconUrl(reward.icon_name) : undefined);
  return <ResilientImage src={icon} alt="" loading="lazy" fallback={<span className="db-tooltip-reward-marker" aria-hidden="true">◇</span>} />;
}

export function QuestRewardPackage({ block, wow, product, lang }: { block: Block; wow: boolean; product: string; lang: Lang }) {
  const copy = tooltipContentCopy[lang];
  const items = rows(block.items);
  return <div className="db-tooltip-quest-info">
    <div><b>{copy.package}:</b> #{String(block.package_id ?? "—")}</div>
    <div className="db-tooltip-muted">{copy.anItemSetFrom}</div>
    {items.length ? <div className="db-tooltip-related db-tooltip-rewards">
      <b>{copy.packageItems}:</b>
      <div className="db-tooltip-reward-group">{items.map((item, index) => {
        const externalID = Number(item.item_external_id ?? 0);
        const entityID = String(item.entity_id ?? "");
        const label = String(item.name || `Item #${externalID || "—"}`);
        const quantity = Number(item.quantity ?? 0);
        const content = <><RewardIcon reward={item} wow={wow} /><span><strong>{label}</strong><small>{quantity > 0 ? `×${formatNumber(quantity, lang, 3)}` : ""}</small></span></>;
        return entityID
          ? <Link className="db-tooltip-reward" href={libraryRecordPath(lang, "item", entityID, externalID || "item", product)} key={`${externalID}-${index}`}>{content}</Link>
          : <span className="db-tooltip-reward" key={`${externalID}-${index}`}>{content}</span>;
      })}</div>
    </div> : <div className="db-tooltip-muted">{copy.thePackageHasNo}</div>}
  </div>;
}

function QuestRewards({ rewards, wow, product, lang }: { rewards: Block[]; wow: boolean; product: string; lang: Lang }) {
  const copy = tooltipContentCopy[lang];
  const guaranteed = rewards.filter((reward) => !Boolean(reward.choice));
  const choices = rewards.filter((reward) => Boolean(reward.choice));
  const renderReward = (reward: Block, index: number) => {
    const type = String(reward.type ?? "other");
    const entityType = String(reward.entity_type || (type === "reputation" ? "faction" : type));
    const externalID = Number(reward.external_id ?? 0);
    const entityID = String(reward.entity_id ?? "");
    const slug = String(reward.slug || externalID || "reward");
    const quality = Number(reward.quality ?? 0);
    const label = String(reward.name || questRewardTypeLabel(type, lang, externalID));
    const amount = Number(reward.amount ?? 0);
    const details = [questRewardAmount(type, amount, lang), Boolean(reward.choice) ? copy.choice : ""].filter(Boolean).join(" · ");
    const content = <><RewardIcon reward={reward} wow={wow} /><span><strong className={`quality-${quality}`}>{label}</strong>{details ? <small>{details}</small> : null}</span></>;
    return entityID
      ? <Link className="db-tooltip-reward" href={libraryRecordPath(lang, entityType, entityID, slug, product)} key={`${type}-${externalID}-${index}`}>{content}</Link>
      : <span className="db-tooltip-reward" key={`${type}-${externalID}-${index}`}>{content}</span>;
  };
  return <div className="db-tooltip-related db-tooltip-rewards">
    <b>{copy.rewards}:</b>
    {guaranteed.length ? <div className="db-tooltip-reward-group">{choices.length ? <em>{copy.guaranteed}</em> : null}{guaranteed.map(renderReward)}</div> : null}
    {choices.length ? <div className="db-tooltip-reward-group"><em>{copy.chooseOneReward}</em>{choices.map(renderReward)}</div> : null}
  </div>;
}

function questRewardAmount(type: string, amount: number, lang: Lang) {
  const copy = tooltipContentCopy[lang];
  if (!Number.isFinite(amount) || amount <= 0) return "";
  const formatted = formatNumber(amount, lang, 3);
  if (type === "experience") return `${formatted} ${copy.unitXp}`;
  if (type === "money") return formatMoney(amount, lang);
  if (type === "reputation") return `+${formatted} ${copy.reputation}`;
  if ((type === "spell" || type === "title") && amount === 1) return "";
  return `×${formatted}`;
}
