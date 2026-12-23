import { useEffect, useRef, useState, type ReactNode } from "react";
import { ListTree, Search, X } from "lucide-react";
import { AtlasInput } from "../src";
import { AtlasFrameFooter } from "../src/AtlasFooter";
import { groups, pages, repository } from "./catalogue";

/** Header, the list of components with its search, the page, the footer. */
export function Layout({ path, children }: { path: string; children: ReactNode }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLElement>(null);
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const found = groups.map((group) => ({ ...group, entries: group.entries.filter((entry) => words.every((word) => `${entry.names.join(" ")} ${entry.use} ${group.name}`.toLowerCase().includes(word))) })).filter((group) => group.entries.length);

  useEffect(() => {
    const keys = (event: KeyboardEvent) => {
      if (event.key !== "/" || (event.target as HTMLElement).closest("input, textarea, select, [contenteditable]")) return;
      event.preventDefault();
      setOpen(true);
      requestAnimationFrame(() => search.current?.focus());
    };
    window.addEventListener("keydown", keys);
    const current = list.current?.querySelector<HTMLElement>("[aria-current]");
    if (current && list.current) list.current.scrollTop = current.offsetTop - list.current.clientHeight / 2;
    return () => window.removeEventListener("keydown", keys);
  }, []);

  const link = (href: string, label: string) => <a href={href} aria-current={path === href ? "page" : undefined}>{label}</a>;
  return (
    <div className="site">
      <header className="top">
        <a className="brand" href="/"><img src="/art/brand/wowarcana-logo.svg" alt="" width={32} height={32} /><span>WowArcana <b>Components</b></span></a>
        <nav aria-label="Main">
          {pages.map((page) => <span key={page.href}>{link(page.href, page.label)}</span>)}
          <a href={repository}>GitHub</a>
        </nav>
        <button type="button" className="browse" aria-expanded={open} aria-controls="list" aria-label={open ? "Close the list" : "All components"} onClick={() => setOpen(!open)}>{open ? <X size={22} /> : <ListTree size={22} />}</button>
      </header>
      <aside className="side" id="list" data-open={open || undefined}>
        <form role="search" action="/" onSubmit={(event) => { event.preventDefault(); const first = found[0]?.entries[0]; if (first && words.length) location.href = `/${first.slug}/`; }}>
          <AtlasInput ref={search} type="search" aria-label="Find a component" placeholder="Find" icon={<Search size={16} />} value={query} onChange={(event) => setQuery(event.target.value)} />
        </form>
        <nav aria-label="Components" ref={list}>
          <ul className="more">{pages.map((page) => <li key={page.href}>{link(page.href, page.label)}</li>)}<li><a href={repository}>GitHub</a></li></ul>
          {found.map((group) => <section key={group.id}><h2>{group.name}</h2><ul>{group.entries.map((entry) => <li key={entry.slug}>{link(`/${entry.slug}/`, entry.title)}</li>)}</ul></section>)}
          {found.length ? null : <p>Nothing found</p>}
        </nav>
      </aside>
      <main className="page">{children}</main>
      <div className="foot"><AtlasFrameFooter locale="en" links={<><a href="https://wowarcana.com">wowarcana.com</a><a href={repository}>Components on GitHub</a><a href="https://github.com/Gildra-Foundation/asset">Artwork on GitHub</a></>} legal="Components under the MIT licence. World of Warcraft is a trademark of Blizzard Entertainment, Inc.; this project is not affiliated with it." /></div>
    </div>
  );
}
