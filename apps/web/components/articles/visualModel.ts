import {
  Fragment,
  Schema,
  type Node as DocNode,
  type NodeSpec,
} from "prosemirror-model";
import {
  schema as base,
  defaultMarkdownParser,
  MarkdownParser,
  defaultMarkdownSerializer,
  MarkdownSerializer,
} from "prosemirror-markdown";

export const catalog = /^\/(?:ru\/)?library\/(items|spells)\/([a-f0-9-]{36})\//;
const embed =
  /^\/(?:ru\/)?(?:talents\/[^?]+\?(?:[^#]*&)?(?:import|build)=|wow\/map\/\d+-[^?]+\?(?:[^#]*&)?pin=)/;

const reference: NodeSpec = {
  attrs: { href: {}, label: {}, title: { default: null } },
  atom: true,
  selectable: true,
  toDOM: (n) => [
    "a",
    { href: n.attrs.href, title: n.attrs.title },
    n.attrs.label,
  ],
  leafText: (n) => n.attrs.label,
};
export const visualSchema = new Schema({
  nodes: base.spec.nodes
    .append({
      record: { ...reference, inline: true, group: "inline" },
      game: { ...reference, group: "block" },
    })
    .update("image", {
      ...base.nodes.image.spec,
      toDOM: (n) => [
        "img",
        {
          ...n.attrs,
          src: /^https:\/\//i.test(n.attrs.src) ? n.attrs.src : null,
          referrerpolicy: "no-referrer",
        },
      ],
    }),
  marks: base.spec.marks.update("link", {
    ...base.marks.link.spec,
    toDOM: (m) => [
      "a",
      {
        href: /^(https?:\/\/|\/(?!\/)|#|mailto:)/i.test(m.attrs.href)
          ? m.attrs.href
          : null,
        title: m.attrs.title,
      },
      0,
    ],
  }),
});
const parser = new MarkdownParser(
  visualSchema,
  defaultMarkdownParser.tokenizer,
  defaultMarkdownParser.tokens,
);

// Standalone links are blocks in the reader, but ordinary inline links stay editable.
export function widgets(node: DocNode): DocNode {
  const only = node.childCount === 1 ? node.firstChild : null;
  if (
    node.type.name === "paragraph" &&
    only?.isText &&
    only.marks.length === 1
  ) {
    const link = visualSchema.marks.link.isInSet(only.marks);
    if (link && embed.test(link.attrs.href))
      return visualSchema.nodes.game.create({
        ...link.attrs,
        label: only.text,
      });
  }
  if (node.isText) {
    const link = visualSchema.marks.link.isInSet(node.marks);
    if (link && catalog.test(link.attrs.href))
      return visualSchema.nodes.record.create(
        { ...link.attrs, label: node.text },
        null,
        link.removeFromSet(node.marks),
      );
  }
  if (node.isLeaf) return node;
  const children: DocNode[] = [];
  node.forEach((child) => children.push(widgets(child)));
  return node.copy(Fragment.from(children));
}
export function readDocument(text: string) {
  return widgets(parser.parse(text));
}
const serializer = new MarkdownSerializer(
  {
    ...defaultMarkdownSerializer.nodes,
    record(state, node) {
      state.write(
        "[" +
          state.esc(node.attrs.label) +
          "](" +
          node.attrs.href.replace(/[()"]/g, "\\$&") +
          (node.attrs.title
            ? ' "' + node.attrs.title.replace(/"/g, '\\"') + '"'
            : "") +
          ")",
      );
    },
    game(state, node, parent, index) {
      state.render(visualSchema.nodes.record.create(node.attrs), parent, index);
      state.closeBlock(node);
    },
  },
  defaultMarkdownSerializer.marks,
);
export function writeDocument(doc: DocNode) {
  return serializer.serialize(doc);
}
