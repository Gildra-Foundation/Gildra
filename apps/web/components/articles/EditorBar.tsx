import { ExternalLink, Plus, Save } from "lucide-react";
import { AtlasButton, AtlasLinkButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasSelect } from "@gildra/atlas-ui/AtlasField";
import type { Draft } from "@/lib/articles/model";
import { p, type Lang } from "@/lib/i18n-paths";
import { editorCopy } from "./editorCopy";
import { newDraft, type ArticleAction } from "./useArticleDraft";
import ui from "./editor.module.css";

/** Which article is open, and saving or publishing it. */
export function EditorBar({
  lang,
  all,
  current,
  status,
  select,
  submit,
}: {
  lang: Lang;
  all: Draft[];
  current: Draft;
  status: string;
  select: (draft: Draft) => void;
  submit: (action: ArticleAction) => void;
}) {
  const copy = editorCopy[lang];
  return (
    <div className={ui.command}>
      <div className={ui.pick}>
        <AtlasSelect
          className={ui.choice}
          aria-label={copy.choose}
          value={current.id}
          onChange={(e) =>
            select(all.find((d) => d.id === e.target.value) || newDraft)
          }
        >
          <option value="">{copy.newArticle}</option>
          {all.map((d) => (
            <option key={d.id} value={d.id}>
              {copy.states[d.scheduled ? "scheduled" : d.live ? "live" : "draft"]}{" "}
              · {d.fields.title}
            </option>
          ))}
        </AtlasSelect>
        <AtlasButton
          icon={<Plus size={16} aria-hidden />}
          onClick={() => select(newDraft)}
        >
          {copy.create}
        </AtlasButton>
        {current.live && (
          <AtlasLinkButton
            icon={<ExternalLink size={16} aria-hidden />}
            href={p(lang, "/articles/" + current.live.slug)}
          >
            {copy.view}
          </AtlasLinkButton>
        )}
      </div>
      <div className={ui.save}>
        <AtlasButton
          icon={<Save size={17} aria-hidden />}
          title="Ctrl / ⌘ + S"
          onClick={() => submit("save")}
        >
          {copy.saveDraft}
        </AtlasButton>
        <AtlasButton
          variant="primary"
          className={ui.publish}
          onClick={() => submit("publish")}
        >
          <span className={ui.ink}>
            {current.live ? copy.update : copy.publish}
          </span>
        </AtlasButton>
      </div>{" "}
      <span role="status">{status}</span>
    </div>
  );
}
