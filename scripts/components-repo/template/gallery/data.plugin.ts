import { readFileSync, readdirSync } from "node:fs";
import { basename, dirname, join, sep } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import type { Plugin } from "vite";

const source = join(dirname(fileURLToPath(import.meta.url)), "../src");
const flat = (text: string) => text.replace(/\/\*\*?[\s\S]*?\*\//g, "").replace(/\s+/g, " ").trim();

/** The props of every component, read from its TypeScript types: name, type, default and the comment beside it. */
function readProps() {
  const files = readdirSync(source).filter((name) => /^Atlas\w+\.tsx$/.test(name)).map((name) => join(source, name));
  const program = ts.createProgram(files, { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, jsx: ts.JsxEmit.ReactJSX, strict: true, noEmit: true, skipLibCheck: true, types: ["vite/client"] });
  const checker = program.getTypeChecker();
  const result: Record<string, { file: string; about: string; types: string; props: { name: string; type: string; optional: boolean; fallback?: string; about: string }[] }> = {};
  for (const file of files) {
    const tree = program.getSourceFile(file)!;
    const types = tree.statements.filter((node) => (ts.isTypeAliasDeclaration(node) || ts.isInterfaceDeclaration(node)) && node.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword) && !/Props$/.test(node.name.text)).map((node) => node.getText()).join("\n\n");
    for (const node of tree.statements) {
      if (!ts.isFunctionDeclaration(node) || !node.name || !/^Atlas/.test(node.name.text) || !node.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword)) continue;
      const [parameter] = node.parameters;
      const fallbacks = new Map<string, string>();
      if (parameter && ts.isObjectBindingPattern(parameter.name)) for (const element of parameter.name.elements) if (element.initializer) fallbacks.set((element.propertyName ?? element.name).getText(), flat(element.initializer.getText()));
      const symbols = parameter ? checker.getTypeAtLocation(parameter).getProperties() : [];
      const props = symbols.flatMap((symbol) => {
        const declaration = symbol.declarations?.find((entry): entry is ts.PropertySignature => ts.isPropertySignature(entry) && entry.getSourceFile().fileName.startsWith(source.split(sep).join("/")) && !entry.getSourceFile().fileName.includes("/valyro-ui/"));
        if (!declaration) return [];
        return [{ name: symbol.name, type: flat(declaration.type?.getText() ?? "any"), optional: Boolean(symbol.flags & ts.SymbolFlags.Optional), fallback: fallbacks.get(symbol.name), about: ts.displayPartsToString(symbol.getDocumentationComment(checker)).replace(/\s+/g, " ") }];
      });
      const own = checker.getSymbolAtLocation(node.name);
      result[node.name.text] = { file: basename(file), about: own ? ts.displayPartsToString(own.getDocumentationComment(checker)).replace(/\s+/g, " ") : "", types, props };
    }
  }
  return result;
}

/** What `npm run art` brought: the files with their sizes and the measures of the frames. */
function readArt() {
  const read = (name: string) => JSON.parse(readFileSync(join(source, "../gallery/public/art", name), "utf8"));
  return { files: read("manifest.json").map(({ file, width, height }: { file: string; width: number; height: number }) => ({ file, width, height })), frames: read("frames.json") };
}

/** Two modules made at build time: `virtual:props` and `virtual:art`. */
export function dataPlugin(): Plugin {
  const modules: Record<string, () => unknown> = { "virtual:props": readProps, "virtual:art": readArt };
  return {
    name: "catalogue-data",
    resolveId: (name) => (name in modules ? `\0${name}` : undefined),
    load: (name) => (name[0] === "\0" && name.slice(1) in modules ? `export default ${JSON.stringify(modules[name.slice(1)]())}` : undefined),
  };
}
