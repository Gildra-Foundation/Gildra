import type { ReactNode } from "react";

/** `code` inside a sentence of the guide. */
export function Words({ text }: { text: string }) {
  return <>{text.split("`").map((part, index) => (index % 2 ? <code key={index}>{part}</code> : part))}</>;
}

const token = /(\/\/.*|\/\*[\s\S]*?\*\/)|("(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`)|(<\/?)([A-Za-z][\w.]*)|\b(import|from|export|default|function|const|return|type|if|else|for|of|new)\b|\b(\d[\d_.]*)\b/g;

/** TSX with four quiet colours: comments, strings, tags and words of the language. */
export function Code({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  let at = 0;
  for (const match of text.matchAll(token)) {
    parts.push(text.slice(at, match.index));
    const [whole, comment, string, bracket, tag, word, number] = match;
    const kind = comment ? "comment" : string ? "string" : tag ? "tag" : word ? "word" : number ? "number" : "";
    parts.push(tag ? <span key={match.index}>{bracket}<i data-code="tag">{tag}</i></span> : <i key={match.index} data-code={kind}>{whole}</i>);
    at = match.index + whole.length;
  }
  parts.push(text.slice(at));
  return <>{parts}</>;
}

/** The same sentence without the marks, for a page description. */
export const plain = (text: string) => text.replaceAll("`", "");
