import Markdown from "react-markdown";
import s from "./articles.module.css";
export function Body({ text, cover }: { text: string; cover: string }) {
  return (
    <div className={s.prose}>
      {cover && /^https:\/\//i.test(cover) && (
        <img src={cover} referrerPolicy="no-referrer" alt="" />
      )}
      <Markdown
        skipHtml
        components={{
          h1: ({ children }) => <h2>{children}</h2>,
          img: ({ src, alt }) =>
            typeof src === "string" && /^https:\/\//i.test(src) ? (
              <img
                src={src}
                alt={alt || ""}
                referrerPolicy="no-referrer"
                loading="lazy"
              />
            ) : null,
        }}
      >
        {text}
      </Markdown>
    </div>
  );
}
