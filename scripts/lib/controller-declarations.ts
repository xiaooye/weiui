import { join, relative } from "node:path";
import ts from "typescript";

/** One compiler context for public controller factories, including re-exported AI controllers. */
export function controllerDeclarations(core: string) {
  const configPath = join(core, "tsconfig.json");
  const config = ts.getParsedCommandLineOfConfigFile(
    configPath,
    {},
    {
      ...ts.sys,
      onUnRecoverableConfigFileDiagnostic: (diagnostic) => {
        throw new Error(ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n"));
      },
    },
  );
  if (config === undefined) throw new Error(`cannot read ${configPath}`);
  const entryFiles = [join(core, "src", "controllers.ts"), join(core, "src", "ai", "index.ts")];
  const program = ts.createProgram(entryFiles, config.options);
  const checker = program.getTypeChecker();
  const exported = new Map<string, ts.Symbol>();
  for (const entryFile of entryFiles) {
    const entrySource = program.getSourceFile(entryFile);
    const moduleSymbol = entrySource && checker.getSymbolAtLocation(entrySource);
    if (moduleSymbol === undefined) throw new Error(`cannot read ${relative(core, entryFile)}`);
    for (const symbol of checker.getExportsOfModule(moduleSymbol))
      if (!exported.has(symbol.name)) exported.set(symbol.name, symbol);
  }

  function lookup(factory: string) {
    const symbol = exported.get(factory);
    if (symbol === undefined)
      throw new Error(`${factory} is exported from neither src/controllers.ts nor src/ai/index.ts`);
    const target = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
    const declaration = target.declarations?.find(ts.isFunctionDeclaration);
    if (declaration === undefined) throw new Error(`${factory} is not a function declaration`);
    const signature = checker.getSignatureFromDeclaration(declaration);
    if (signature === undefined) throw new Error(`${factory} has no signature`);

    return { signature, declaration };
  }
  return { checker, lookup };
}
