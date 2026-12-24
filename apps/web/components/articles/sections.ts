type Section = { title: string; id: string; level: number };

/** The headings of an article for its contents; an id is the heading's line, as the text's own headings have it. */
export function sectionsOf(text: string): Section[] {
  const sections: Section[] = [];
  let fence = "";
  text.split("\n").forEach((line, i) => {
    const block = line.match(/^ {0,3}(`{3,}|~{3,})/);
    if (block) {
      if (!fence) fence = block[1];
      else if (block[1].startsWith(fence)) fence = "";
      return;
    }
    if (fence) return;
    const match = line.match(/^ {0,3}(#{1,3})\s+(.+)/);
    if (match)
      sections.push({
        id: "section-" + (i + 1),
        level: match[1].length,
        title: match[2]
          .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
          .replace(/[*_`]/g, "")
          .trim(),
      });
  });
  return sections;
}
