"use client";
import { useEffect, useRef, useState, useId } from "react";
import { createRoot } from "react-dom/client";
import { EditorState, TextSelection, type Command } from "prosemirror-state";
import { EditorView, type NodeViewConstructor } from "prosemirror-view";
import { Fragment, Slice } from "prosemirror-model";
import { history, undo, redo } from "prosemirror-history";
import {
  baseKeymap,
  wrapIn,
  setBlockType,
  toggleMark,
  chainCommands,
  lift,
  exitCode,
} from "prosemirror-commands";
import {
  wrapInList,
  liftListItem,
  splitListItem,
  sinkListItem,
} from "prosemirror-schema-list";
import { keymap } from "prosemirror-keymap";
import { gapCursor } from "prosemirror-gapcursor";
import "prosemirror-view/style/prosemirror.css";
import "prosemirror-gapcursor/style/gapcursor.css";
import {
  Bold,
  Italic,
  List,
  ListOrdered,
  Quote,
  Image as ImageIcon,
  Link2,
  Undo2,
  Redo2,
  Unlink,
  ArrowDown,
  Trash2,
} from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { LibraryHoverPreview } from "@/components/library/LibraryHoverPreview";
import { limits } from "@/lib/articles/model";
import type { Lang } from "@/lib/i18n-paths";
import { RecordLink, embedded } from "./Body";
import { Insert } from "./Insert";
import {
  visualSchema as schema,
  readDocument,
  writeDocument,
  widgets,
  catalog,
} from "./visualModel";
import ui from "./editor.module.css";
import s from "./articles.module.css";
import v from "./visual.module.css";

const { nodes, marks } = schema;
const bold = toggleMark(marks.strong),
  italic = toggleMark(marks.em);
function commands(openLink: () => void) {
  return [
    history(),
    gapCursor(),
    keymap({
      "Mod-b": bold,
      "Mod-i": italic,
      "Mod-k": () => {
        openLink();
        return true;
      },
      "Mod-z": undo,
      "Mod-y": redo,
      "Shift-Mod-z": redo,
      Enter: splitListItem(nodes.list_item),
      Tab: sinkListItem(nodes.list_item),
      "Shift-Tab": liftListItem(nodes.list_item),
      "Shift-Enter": chainCommands(exitCode, (state, dispatch) => {
        dispatch?.(
          state.tr
            .replaceSelectionWith(nodes.hard_break.create())
            .scrollIntoView(),
        );
        return true;
      }),
    }),
    keymap(baseKeymap),
  ];
}

function gameView(lang: Lang): NodeViewConstructor {
  return (node, view, getPos) => {
    const inline = node.isInline;
    const dom = document.createElement(inline ? "span" : "div");
    dom.contentEditable = "false";
    dom.className = inline ? v.record : v.widget;
    const root = createRoot(dom);
    const { href, label } = node.attrs;
    const match = href.match(catalog);
    const ru = lang === "ru";
    function edit(remove: boolean) {
      const from = getPos();
      if (from == null || !view.editable) return;
      const end = from + node.nodeSize;
      const tr = view.state.tr;
      if (remove) tr.delete(from, end);
      else {
        tr.insert(end, nodes.paragraph.create());
        tr.setSelection(TextSelection.create(tr.doc, end + 1));
      }
      view.dispatch(tr.scrollIntoView());
      view.focus();
    }
    root.render(
      match ? (
        <RecordLink
          href={href}
          lang={lang}
          type={match[1] === "items" ? "item" : "spell"}
          id={match[2]}
        >
          {label}
        </RecordLink>
      ) : (
        <>
          <div className={v.widgetActions}>
            <AtlasButton
              size="sm"
              icon={<ArrowDown size={15} />}
              onClick={() => edit(false)}
            >
              {ru ? "Абзац ниже" : "Add paragraph below"}
            </AtlasButton>
            <AtlasButton
              size="sm"
              icon={<Trash2 size={15} />}
              onClick={() => edit(true)}
            >
              {ru ? "Удалить блок" : "Remove block"}
            </AtlasButton>
          </div>
          {embedded(href, lang) || <span>{label}</span>}
        </>
      ),
    );
    return {
      dom,
      ignoreMutation: () => true,
      stopEvent: () => true,
      destroy() {
        queueMicrotask(() => root.unmount());
      },
    };
  };
}

type Props = {
  lang: Lang;
  text: string;
  busy: boolean;
  change: (text: string) => void;
  cover: (url: string) => void;
  working: (value: boolean) => void;
};
export default function Visual({
  lang,
  text,
  busy,
  change,
  cover,
  working,
}: Props) {
  const ru = lang === "ru",
    id = useId();
  const host = useRef<HTMLDivElement>(null),
    viewRef = useRef<EditorView | null>(null);
  const saved = useRef(text),
    onChange = useRef(change);
  const [, refresh] = useState(0);
  const [error, warn] = useState("");
  const [panel, setPanel] = useState<"link" | "image" | null>(null);
  const [label, name] = useState(""),
    [url, address] = useState("");
  const range = useRef({ from: 0, to: 0 });
  useEffect(() => {
    onChange.current = change;
  }, [change]);
  function open(mode: "image" | "link") {
    const view = viewRef.current;
    if (!view) return;
    const { doc, selection } = view.state;
    let { from, to } = selection;
    const link = marks.link.isInSet(selection.$from.marks());
    if (link && selection.empty) {
      const cursor = selection.$from;
      const text = cursor.parent.maybeChild(cursor.index());
      if (text && link.isInSet(text.marks)) {
        from -= cursor.textOffset;
        to = from + text.nodeSize;
      }
    }
    range.current = { from, to };
    name(doc.textBetween(from, to, " "));
    address(mode === "link" && link ? link.attrs.href : "");
    warn("");
    setPanel(mode);
  }
  useEffect(() => {
    const widget = gameView(lang);
    const plugins = commands(() => open("link"));
    const view: EditorView = new EditorView(host.current!, {
      state: EditorState.create({ doc: readDocument(saved.current), plugins }),
      nodeViews: { game: widget, record: widget },
      attributes: {
        role: "textbox",
        "aria-label": ru ? "Текст статьи" : "Article text",
        "aria-multiline": "true",
        class: v.canvas,
      },
      handleDOMEvents: {
        click(_view, event) {
          if (event.target instanceof Element && event.target.closest("a")) {
            event.preventDefault();
            return true;
          }
          return false;
        },
      },
      transformPasted(slice) {
        const parts: (typeof slice.content.firstChild)[] = [];
        slice.content.forEach((n) => parts.push(widgets(n)));
        const content = Fragment.fromArray(parts.filter((n) => !!n));
        return Slice.maxOpen(content);
      },
      dispatchTransaction(tr) {
        const state = view.state.apply(tr);
        if (tr.selectionSet || tr.docChanged) setPanel(null);
        if (tr.docChanged) {
          const value = writeDocument(state.doc);
          if (value.length > limits.body) {
            warn(ru ? "Слишком длинная статья" : "Article too long");
            return;
          }
          saved.current = value;
          warn("");
          onChange.current(value);
        }
        view.updateState(state);
        refresh((n) => n + 1);
      },
    });
    viewRef.current = view;
    return () => {
      viewRef.current = null;
      view.destroy();
    };
  }, [lang, ru]);
  useEffect(() => {
    const view = viewRef.current;
    if (!view || saved.current === text) return;
    saved.current = text;
    setPanel(null);
    warn("");
    view.updateState(
      EditorState.create({
        doc: readDocument(text),
        plugins: view.state.plugins,
      }),
    );
    refresh((n) => n + 1);
  }, [text]);
  useEffect(() => {
    viewRef.current?.setProps({ editable: () => !busy });
  }, [busy]);
  function apply(command: Command) {
    const view = viewRef.current;
    if (!view || busy) return;
    setPanel(null);
    command(view.state, view.dispatch, view);
    view.focus();
  }
  function insert(markup: string) {
    const view = viewRef.current;
    if (!view) return;
    const doc = readDocument(markup);
    const node = doc.firstChild;
    if (!node) return;
    const tr = view.state.tr;
    if (node.type === nodes.paragraph)
      tr.replaceSelection(new Slice(node.content, 0, 0));
    else tr.replaceSelectionWith(node, false);
    view.dispatch(tr.scrollIntoView());
    requestAnimationFrame(() => view.focus());
  }
  function addLink() {
    const view = viewRef.current;
    if (!view) return;
    const href = url.trim(),
      image = panel === "image";
    if (
      !(image ? /^https:\/\//i : /^(https?:\/\/|\/(?!\/)|#)/i).test(href) ||
      /\s/.test(href) ||
      !URL.canParse(href, location.origin)
    ) {
      warn(ru ? "Проверьте адрес ссылки" : "Check the URL");
      return;
    }
    const { from, to } = range.current;
    const node = image
      ? nodes.image.create({ src: href, alt: label })
      : widgets(
          schema.text(label.trim() || href, [marks.link.create({ href })]),
        );
    view.dispatch(view.state.tr.replaceWith(from, to, node).scrollIntoView());
    setPanel(null);
    view.focus();
  }
  const state = viewRef.current?.state;
  const cursor = state?.selection.$from;
  const active = (type: string) =>
    !!cursor &&
    Array.from(
      { length: cursor.depth },
      (_, i) => cursor.node(i + 1).type.name,
    ).includes(type);
  const has = (type: string) =>
    !!cursor && !!marks[type].isInSet(state?.storedMarks || cursor.marks());
  const heading = (level: number) => cursor?.parent.attrs.level === level;
  function list(type: "bullet_list" | "ordered_list") {
    const other = type === "bullet_list" ? "ordered_list" : "bullet_list";
    if (active(type)) return apply(liftListItem(nodes.list_item));
    if (active(other) && cursor) {
      for (let i = cursor.depth; i > 0; i--)
        if (cursor.node(i).type === nodes[other]) {
          const view = viewRef.current!;
          view.dispatch(
            view.state.tr.setNodeMarkup(cursor.before(i), nodes[type]),
          );
          view.focus();
          return;
        }
    }
    apply(wrapInList(nodes[type]));
  }
  const tools = [
    [Bold, "Жирный", "Bold", () => apply(bold), has("strong")],
    [Italic, "Курсив", "Italic", () => apply(italic), has("em")],
    [
      Quote,
      "Цитата",
      "Quote",
      () => apply(active("blockquote") ? lift : wrapIn(nodes.blockquote)),
      active("blockquote"),
    ],
    [
      ListOrdered,
      "Нумерованный список",
      "Numbered list",
      () => list("ordered_list"),
      active("ordered_list"),
    ],
    [List, "Список", "List", () => list("bullet_list"), active("bullet_list")],
    [Link2, "Ссылка", "Link", () => open("link"), has("link")],
    [ImageIcon, "Картинка по ссылке", "Image URL", () => open("image"), false],
    [Undo2, "Отменить", "Undo", () => apply(undo), undefined],
    [Redo2, "Повторить", "Redo", () => apply(redo), undefined],
  ] as const;
  return (
    <>
      <div className={ui.tools}>
        <div
          className={ui.format}
          role="group"
          aria-label={ru ? "Форматирование" : "Formatting"}
          onMouseDown={(e) => e.preventDefault()}
        >
          {[2, 3].map((n) => (
            <AtlasButton
              key={n}
              size="sm"
              aria-pressed={heading(n)}
              onClick={() =>
                apply(
                  heading(n)
                    ? setBlockType(nodes.paragraph)
                    : setBlockType(nodes.heading, { level: n }),
                )
              }
            >
              H{n}
            </AtlasButton>
          ))}
          {tools.map(([Icon, r, e, run, pressed]) => (
            <AtlasButton
              key={e}
              size="sm"
              title={ru ? r : e}
              aria-label={ru ? r : e}
              aria-pressed={pressed}
              onClick={run}
            >
              <Icon aria-hidden size={18} />
            </AtlasButton>
          ))}
        </div>
        {panel && (
          <div
            className={v.linkForm}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setPanel(null);
                warn("");
                viewRef.current?.focus();
              } else if (
                e.key === "Enter" &&
                e.target instanceof HTMLInputElement
              ) {
                e.preventDefault();
                addLink();
              }
            }}
          >
            <label>
              {panel === "image"
                ? ru
                  ? "Описание"
                  : "Description"
                : ru
                  ? "Текст ссылки"
                  : "Link text"}
              <input value={label} onChange={(e) => name(e.target.value)} />
            </label>
            <label>
              URL
              <input
                autoFocus
                placeholder="https://"
                value={url}
                onChange={(e) => address(e.target.value)}
              />
            </label>
            <AtlasButton onClick={addLink}>
              {ru ? "Вставить" : "Insert"}
            </AtlasButton>
            {panel === "link" && has("link") && (
              <AtlasButton
                icon={<Unlink size={16} />}
                onClick={() => {
                  const view = viewRef.current!;
                  view.dispatch(
                    view.state.tr.removeMark(
                      range.current.from,
                      range.current.to,
                      marks.link,
                    ),
                  );
                  setPanel(null);
                  view.focus();
                }}
              >
                {ru ? "Убрать ссылку" : "Unlink"}
              </AtlasButton>
            )}
            <AtlasButton
              onClick={() => {
                setPanel(null);
                warn("");
                viewRef.current?.focus();
              }}
            >
              {ru ? "Закрыть" : "Close"}
            </AtlasButton>
          </div>
        )}
        <Insert lang={lang} insert={insert} cover={cover} working={working} />
      </div>
      {error && <span role="alert">{error}</span>}
      <div
        id={id}
        className={s.prose + " " + v.paper}
        data-placeholder={ru ? "Начните писать статью…" : "Start writing…"}
        ref={host}
      />
      <LibraryHoverPreview
        rootId={id}
        lang={lang}
        loadingLabel={ru ? "Загрузка…" : "Loading…"}
      />
    </>
  );
}
