import type { Lang } from "@/lib/i18n-paths";
import type { PartyRole } from "../../shared/dungeons/dungeonSaves";
import { dungeonLayouts } from "../formationCopy";
import type { Stop } from "../guide.types";

type Job = Exclude<PartyRole, "all">;
type Advice = Record<Job, [en: string, ru: string]>;

const riders: Advice = {
  tank: ["Wait for the riders to move away from Grox. Pull them back around the bend towards the entrance.", "Дождитесь, пока всадники отъедут от Грокса. Уведите их за поворот к входу."],
  healer: ["Stand on the entrance side of the bend. Keep the tank in sight without stepping into the patrol’s path.", "Останьтесь у поворота со стороны входа. Держите танка в поле зрения и не выходите под патруль."],
  dps: ["Let the riders round the bend before attacking the tank’s target. Don’t chase them towards Grox.", "Дождитесь всадников за поворотом и бейте цель танка. Не преследуйте их в сторону Грокса."],
};
const pack: Advice = {
  tank: ["Pick up the whole group before moving. Intercept enemies heading for the healer.", "Соберите всю группу перед перемещением. Перехватите тех, кто пошёл к лекарю."],
  healer: ["Keep a clear path to the tank. If an enemy turns to you, bring it to the tank.", "Оставьте свободный проход к танку. Если противник переключится на вас, подведите его к танку."],
  dps: ["Focus the marked target first. Wait until the tank has the whole pack before using area attacks.", "Сначала бейте отмеченную цель. Дождитесь, пока танк соберёт всех, прежде чем бить по площади."],
};
const patrol: Advice = {
  tank: ["Wait for a gap between groups and bring the patrol back to cleared ground.", "Дождитесь разрыва между группами и отведите патруль на зачищенную площадку."],
  healer: ["Stay off the patrol route and keep the tank in sight during the pull.", "Встаньте в стороне от пути патруля, чтобы видеть танка с начала пула."],
  dps: ["Let the patrol reach the tank before attacking. Avoid hitting the next group.", "Дайте патрулю подойти к танку. Следите, чтобы атаки не задели следующую группу."],
};
const front: Advice = {
  tank: ["Face the enemy away from the party. Keep its facing steady as allies move in.", "Разверните противника от группы. Не поворачивайте его, пока союзники занимают позиции."],
  healer: ["Stand to the side where you can reach the tank without crossing in front.", "Встаньте сбоку так, чтобы лечить танка, не проходя перед противником."],
  dps: ["Attack from the flank or rear. Move with the tank if the enemy turns.", "Атакуйте сбоку или со спины. При развороте противника смещайтесь вслед за танком."],
};
const spread: Advice = {
  tank: ["Hold the centre so the party can spread within healing range.", "Удерживайте цель в центре, чтобы группа могла рассредоточиться в радиусе лечения."],
  healer: ["Check that both edges of the spread are in healing range.", "Проверьте, что достаёте лечением до игроков с обоих краёв."],
  dps: ["Leave space between players without moving out of healing range.", "Оставьте промежуток до соседей, оставаясь в радиусе лечения."],
};
const movement: Advice = {
  tank: ["Choose a clear retreat path and move without dragging the fight into another pack.", "Заранее выберите свободный путь отхода. При перемещении не зацепите соседнюю группу."],
  healer: ["Move early enough to keep the tank in range while the group relocates.", "Сдвигайтесь заранее, чтобы при переходе группы танк оставался в радиусе лечения."],
  dps: ["Leave room to retreat and stop attacking if needed to reach safe ground.", "Оставьте место для отхода. Если нужно, прервите атаку и выйдите в безопасную зону."],
};
const single: Advice = {
  tank: ["Check the healer’s position before engaging. Hold the fight within their line of sight.", "Перед пулом проверьте позицию лекаря. Удерживайте цель в его поле зрения."],
  healer: ["Stay outside melee range with a clear line to the tank. Check your mana before the pull.", "Встаньте вне ближнего боя так, чтобы видеть танка. Перед пулом проверьте запас маны."],
  dps: ["Let the tank establish threat first. Watch your threat during burst damage.", "Дайте танку набрать угрозу. Следите за своей угрозой во время усиления урона."],
};
const layouts: Partial<Record<typeof dungeonLayouts[string], Advice>> = {
  pair: pack, reinforce: pack, pack, spread, front, flank: front,
  wall: { ...front, tank: ["Stand with your back to the wall and face the enemy away from allies.", "Встаньте спиной к стене и разверните противника от союзников."] },
  avoid: movement, nova: movement, run: movement, clear: movement,
};

export function roleAdvice(name: string, role: PartyRole, lang: Lang, stop?: Stop) {
  if (role === "all") return;
  const advice = name === "Twilight Outrider" ? riders
    : !stop || stop.kind === "boss" ? layouts[dungeonLayouts[name]] ?? single
    : stop.patrol ? patrol
    : stop.units.length > 1 || stop.units[0].count > 1 ? pack : single;
  return advice[role][lang === "ru" ? 1 : 0];
}
