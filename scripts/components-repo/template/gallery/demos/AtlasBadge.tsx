import { AtlasBadge } from "../../src";
import { TankIcon } from "../../src/icons/game";

export default function Example() {
  return (
    <div className="row">
      <AtlasBadge tone="accent">New</AtlasBadge><AtlasBadge icon={<TankIcon />}>Tank</AtlasBadge><AtlasBadge tone="positive">Up</AtlasBadge><AtlasBadge tone="negative">Down</AtlasBadge>
      <AtlasBadge tone="caution">Hard</AtlasBadge><AtlasBadge tone="info">Classic</AtlasBadge><AtlasBadge><span lang="ru">Эпохальный</span></AtlasBadge>
    </div>
  );
}
