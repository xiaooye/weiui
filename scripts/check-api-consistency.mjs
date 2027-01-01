// One naming rule for the public API, checked: Core's controller options (as the generated
// specification lists them, typed by Core's declarations) and the React runtime's prop and option
// types (every exported `…Props` / `Use…Options`, read with the TypeScript compiler API). A prop
// the platform declares (`onChange` on an input, `checked` on a native checkbox) passes through
// with the platform's name and is not checked: only what WeiUI declares itself is.
//
//   node scripts/check-api-consistency.mjs      fail on a violation (pnpm check:consistency)
//
// The rules, each counted against what most components already did before it was written down:
//
//   state     A piece of state a consumer can own is `x` / `defaultX` / `onXChange`, named alike in
//             Core and React: `defaultX` and `x` together need `onXChange`; `defaultX` needs `x` or
//             `onXChange`; a React type that matches a Core controller uses Core's state names.
//   onChange  WeiUI never declares an `onChange` of its own: a value reports through
//             `onValueChange` (the platform's `onChange` on a native element passes through).
//   callback  A callback is `on<Thing>` (`on<Thing>Change`, not `onChange<Thing>`), gets the value
//             first and at most a details object second.
//   boolean   A boolean is a bare adjective or a base-form verb phrase: never `isX` / `hasX`, and
//             `allowX` / `showX`, not `allowsX` / `showsX`.
//   orientation  `"horizontal" | "vertical"`, both and nothing else.
//   side      `top | bottom | start | end`, all four; physical `left | right` only where they were
//             accepted before this rule (the allow-list below).
//   align     `start | center | end`, nothing else.
//   placement Placement is `side` + `align`: no `placement` prop.
//   size      `sm | md | lg`, with `xs` / `xl` where a scale goes further.
//   color     An intent is called `color` (never `variant`, `intent`, `tone`, `status`), its values
//             from one vocabulary: `default primary success warning destructive info`.
//   time      A wait before something happens is `…Delay`, a length of time `…Duration`, both in
//             milliseconds and numbers: no bare `delay`, no `delayDuration`, no `…Ms`/`…Timeout`.
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const core = join(root, "packages", "core");
const react = join(root, "packages", "react");

/* ---------------------------------------------------------------------------------------------
 * Allow-lists. Every entry is a genuine exception, with the reason it is one; keys are
 * `<surface>.<prop>` where the surface is a Core controller (`core:Input`) or a React type
 * (`react:ButtonProps`).
 * ------------------------------------------------------------------------------------------- */

/** `state`: an `x` + `defaultX` pair that reports through something other than `onXChange`. */
const stateExceptions = new Map([
  // A text field's value changes through the element's own `input` event, which the runtime
  // forwards as the platform's `onChange`: Core never sees a keystroke to report.
  ["core:Input.value", "native input event reports it"],
  // The runtimes report the typed value by one name everywhere (`onValueChange`, Vue's
  // `update:value`): the blueprint's model of the field, over the same native event.
  ["react:InputProps.onValueChange", "the blueprint's value model, every runtime has it"],
  ["react:TextareaProps.onValueChange", "the blueprint's value model, every runtime has it"],
  ["core:Textarea.value", "native input event reports it"],
  ["react/headless:UseInputOptions.value", "native input event reports it"],
  ["react/headless:UseTextareaOptions.value", "native input event reports it"],
  // `indeterminate` is set by the owner and cleared by a click, which reports `onCheckedChange`.
  ["core:Checkbox.indeterminate", "a click clears it and reports onCheckedChange"],
  ["core:Choice.indeterminate", "a click clears it and reports onCheckedChange"],
  ["core:Switch.indeterminate", "a click clears it and reports onCheckedChange"],
  // The alpha a picker starts with is part of the value once chosen; `onValueChange` reports it.
  ["core:ColorPicker.alpha", "the alpha is part of the reported color"],
  ["react:CheckboxProps.indeterminate", "a click clears it and reports onCheckedChange"],
  [
    "react/headless:UseCheckboxOptions.indeterminate",
    "a click clears it and reports onCheckedChange",
  ],
  ["react:ColorPickerProps.alpha", "the alpha is part of the reported color"],
  ["react/headless:UseColorPickerOptions.alpha", "the alpha is part of the reported color"],
  // A splitter panel's starting size: the sizes are the splitter's state (`sizes`, `onSizesChange`).
  ["react:SplitterPanelProps.size", "the splitter owns the sizes"],
]);

/** `boolean`: a name that is not an adjective, kept because it states a fact, not a setting. */
const booleanExceptions = new Map([
  // Whether the field renders a description: the runtime reports what its children hold, so that
  // `aria-describedby` points at an element that exists. Not a choice a consumer makes.
  ["core:Field.hasDescription", "a fact about the rendered children"],
  ["react/headless:UseFieldOptions.hasDescription", "a fact about the rendered children"],
]);

/** `side`: components that accepted physical `left` / `right` before the rule. */
const physicalSides = new Set([
  "core:Drawer",
  "core:SwipeDismiss",
  "react:DrawerProps",
  "react/headless:UseDrawerOptions",
  "react:MenuProps",
  "react:PopoverProps",
  "react:TooltipProps",
  "react/headless:UseFloatingMenuOptions",
]);

/** `size`: values outside the scale, where the component's sizes are not a scale. */
const sizeExceptions = new Map([
  // A square button that holds only an icon: a shape, which the size prop has always carried.
  ["react:ButtonProps.icon", "a square icon-only button"],
  ["react:ButtonGroupProps.icon", "a square icon-only button"],
  // The largest round button, a step past the scale: a player's one big control.
  ["react:ButtonProps.2xl", "a step past the scale"],
  ["react:ButtonGroupProps.2xl", "a step past the scale"],
  // Text sizes are the type scale's own steps, where `base` is the body size.
  ["react:TextProps.base", "the type scale's body step"],
  ["react:TextProps.2xl", "the type scale's title step"],
  ["react:TextProps.4xl", "the type scale's largest step"],
  ["react:ProseProps.base", "the type scale's body step"],
  // A dialog that covers the viewport.
  ["react:DialogContentProps.full", "covers the viewport"],
  ["react:DialogContentProps.screen", "covers the viewport, edge to edge"],
  // A heading's size is the level it looks like, and one past all of them.
  ["react:HeadingProps.display", "a step past the heading levels"],
]);

/** `color`: values outside the intent vocabulary, where a color is not an intent. */
const colorExceptions = new Map([
  // Text colors include the two neutral text tokens.
  ["react:TextProps.foreground", "neutral text token"],
  ["react:TextProps.muted", "neutral text token"],
  // A button in the text's own color, which says nothing about its intent.
  ["react:ButtonProps.neutral", "neutral text token"],
  // How the thing an item stands for is, in a dot; the item's own intent is its `color`.
  ["react:ListItemProps.status", "the state of what it stands for"],
  ["react:MediaItemProps.status", "its ListItem's own"],
  // An app bar is painted with a surface, not an intent.
  ["react:AppBarProps.surface", "surface, not intent"],
  ["react:AppBarProps.transparent", "surface, not intent"],
  // A toast shows one record of the toast store, whose field has been `variant` since `toast()`
  // took `{ variant }`: the part repeats the record's name.
  ["react:ToastProps.variant", "the toast record's field"],
]);

/** `placement`: a prop that places something but is not side + align. */
const placementExceptions = new Map([
  ["react:MediaBarProps.position", "a time, in seconds"],
  ["react:LyricsProps.position", "a time, in seconds"],
  ["react/headless:UseLyricsOptions.position", "a time, in seconds"],
  ["react/headless:UseMediaBarOptions.position", "a time, in seconds"],
  ["react:DrawerProps.anchor", "the element it stands by, not where"],
  ["react/headless:UseDrawerOptions.anchor", "the element it stands by, not where"],
  ["core:Drawer.anchor", "the element it stands by, not where"],
  ["core:MediaBar.position", "a time, in seconds"],
  ["core:Lyrics.position", "a time, in seconds"],
  // Where the toasts stack: a corner or edge of the viewport, not a side of an anchor.
  ["core:Toaster.position", "a viewport corner"],
  ["react:ToasterProps.position", "a viewport corner"],
  ["react/headless:UseToasterOptions.position", "a viewport corner"],
  // CSS positioning of the bar (static / sticky / fixed), not a placement.
  ["react:AppBarProps.position", "CSS position scheme"],
  // The part of the picture that stays in the frame.
  ["core:Image.position", "CSS object-position"],
  ["react:ImageProps.position", "CSS object-position"],
  ["react/headless:UseImageOptions.position", "CSS object-position"],
  // Where a dialog stands in the window: it has no anchor.
  ["react:DialogContentProps.placement", "a place in the viewport"],
  // The item its reader was at, and how far from the top: what the area is scrolled to.
  ["core:ScrollArea.anchor", "a place in the content"],
  ["react:ScrollAreaProps.anchor", "a place in the content"],
  ["react/headless:UseScrollAreaOptions.anchor", "a place in the content"],
]);

/** `callback`: an `on…` prop with more than value + details, or a non-function `on…` name. */
const callbackExceptions = new Map([
  // The label a switch shows in its on state (beside `offLabel`): content, not a callback.
  ["react:SwitchProps.onLabel", "the on state's label"],
]);

/* --------------------------------------------------------------------------------------------- */

const problems = [];
const report = (surface, prop, rule, message) =>
  problems.push(`${surface}.${prop}  [${rule}]  ${message}`);

/** A loaded TypeScript program over `entries`, with `tsconfig` for its options. */
function load(tsconfig, entries) {
  const config = ts.getParsedCommandLineOfConfigFile(
    tsconfig,
    {},
    {
      ...ts.sys,
      onUnRecoverableConfigFileDiagnostic: (diagnostic) => {
        throw new Error(ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n"));
      },
    },
  );
  if (config === undefined) throw new Error(`cannot read ${tsconfig}`);
  const files = entries.map((file) => file.replace(/\\/g, "/"));
  const program = ts.createProgram(files, { ...config.options, noEmit: true });
  return { program, checker: program.getTypeChecker(), files };
}

/** The string literals a type can be, looking through `Live<T>`, `() => T` and `undefined`. */
function literalsOf(checker, type, seen = new Set()) {
  if (seen.has(type)) return [];
  seen.add(type);
  if (type.isStringLiteral()) return [type.value];
  if (type.isUnion()) return type.types.flatMap((member) => literalsOf(checker, member, seen));
  const [call] = type.getCallSignatures();
  if (call !== undefined && call.parameters.length === 0)
    return literalsOf(checker, call.getReturnType(), seen);
  return [];
}

/** Whether a type is (an accessor of) a boolean. */
function isBooleanish(checker, type) {
  const members = type.isUnion() ? type.types : [type];
  let sawBoolean = false;
  for (const member of members) {
    if (member.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null)) continue;
    if (member.flags & ts.TypeFlags.BooleanLike) {
      sawBoolean = true;
      continue;
    }
    const [call] = member.getCallSignatures();
    if (call !== undefined && call.parameters.length === 0) {
      if (isBooleanish(checker, call.getReturnType())) {
        sawBoolean = true;
        continue;
      }
    }
    return false;
  }
  return sawBoolean;
}

/** Whether a type is (an accessor of) a number. */
function isNumberish(type) {
  const members = type.isUnion() ? type.types : [type];
  let sawNumber = false;
  for (const member of members) {
    if (member.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null)) continue;
    if (member.flags & ts.TypeFlags.NumberLike) {
      sawNumber = true;
      continue;
    }
    const [call] = member.getCallSignatures();
    if (call !== undefined && call.parameters.length === 0 && isNumberish(call.getReturnType())) {
      sawNumber = true;
      continue;
    }
    return false;
  }
  return sawNumber;
}

/** The call signature of a callback prop, if its type (without `undefined`) is one function. */
function callbackOf(checker, type) {
  const plain = checker.getNonNullableType(type);
  const signatures = plain.getCallSignatures();
  return signatures.length === 1 ? signatures[0] : undefined;
}

/**
 * One surface: a name, and its props as `{ name, type, optional }`, typed for the checker that
 * read them.
 */
function checkSurface(surface, props, checker, coreStates) {
  const names = new Set(props.map((prop) => prop.name));
  const upper = (name) => name[0].toUpperCase() + name.slice(1);
  const lower = (name) => name[0].toLowerCase() + name.slice(1);

  for (const prop of props) {
    const { name, type } = prop;
    const key = `${surface}.${name}`;

    /* state */
    const defaulted = /^default([A-Z]\w*)$/.exec(name);
    if (defaulted && !stateExceptions.has(`${surface}.${lower(defaulted[1])}`)) {
      const state = lower(defaulted[1]);
      const change = `on${defaulted[1]}Change`;
      if (!names.has(state) && !names.has(change))
        report(
          surface,
          name,
          "state",
          `\`${name}\` has neither \`${state}\` nor \`${change}\`: its names do not line up`,
        );
      else if (names.has(state) && !names.has(change))
        report(
          surface,
          state,
          "state",
          `\`${state}\` / \`${name}\` report through something other than \`${change}\``,
        );
    }

    /* onChange */
    if (name === "onChange")
      report(
        surface,
        name,
        "onChange",
        "WeiUI declares no `onChange` of its own: report a value through `onValueChange`",
      );

    /* callback */
    if (/^on[A-Z]/.test(name) && !callbackExceptions.has(key)) {
      const call = callbackOf(checker, type);
      if (call === undefined) report(surface, name, "callback", "an `on…` prop is one function");
      else if (call.parameters.length > 2)
        report(
          surface,
          name,
          "callback",
          `takes ${call.parameters.length} arguments: the value, then at most one details object`,
        );
    } else if (/^on[a-z]/.test(name)) report(surface, name, "callback", "write `on<Thing>`");
    if (/^onChange[A-Z]/.test(name))
      report(surface, name, "callback", "a change of a thing is `on<Thing>Change`");

    /* boolean */
    if (/^(is|has|allows|shows)[A-Z]/.test(name) && isBooleanish(checker, type)) {
      if (!booleanExceptions.has(key))
        report(
          surface,
          name,
          "boolean",
          "a boolean is a bare adjective (`disabled`), or a base-form verb (`allowClear`)",
        );
    }

    const literals = literalsOf(checker, type);

    /* orientation */
    if (name === "orientation") {
      const values = [...new Set(literals)].sort().join("|");
      if (values !== "horizontal|vertical")
        report(
          surface,
          name,
          "orientation",
          `is ${values || "not a union"}: \`"horizontal" | "vertical"\``,
        );
    }

    /* side */
    if (name === "side") {
      const physical = physicalSides.has(surface);
      const allowed = new Set([
        "top",
        "bottom",
        "start",
        "end",
        ...(physical ? ["left", "right"] : []),
      ]);
      for (const value of literals)
        if (!allowed.has(value))
          report(
            surface,
            name,
            "side",
            `\`${value}\`: top | bottom | start | end${physical ? " | left | right" : ""}`,
          );
      for (const value of ["top", "bottom", "start", "end"])
        if (!literals.includes(value)) report(surface, name, "side", `lacks \`${value}\``);
    }

    /* align */
    if (name === "align")
      for (const value of literals)
        if (!["start", "center", "end"].includes(value))
          report(surface, name, "align", `\`${value}\`: start | center | end`);

    /* placement */
    if (["placement", "position", "anchor"].includes(name) && !placementExceptions.has(key))
      report(surface, name, "placement", "placement is `side` + `align`");

    /* size */
    if (name === "size")
      for (const value of literals)
        if (
          !["xs", "sm", "md", "lg", "xl"].includes(value) &&
          !sizeExceptions.has(`${surface}.${value}`)
        )
          report(surface, name, "size", `\`${value}\`: xs | sm | md | lg | xl`);

    /* color */
    const intents = ["primary", "success", "warning", "destructive", "danger", "error", "info"];
    if (name === "color") {
      for (const value of literals)
        if (
          !["default", "primary", "success", "warning", "destructive", "info"].includes(value) &&
          !colorExceptions.has(`${surface}.${value}`)
        )
          report(
            surface,
            name,
            "color",
            `\`${value}\`: default | primary | success | warning | destructive | info`,
          );
    } else if (
      literals.filter((value) => intents.includes(value)).length >= 2 &&
      !colorExceptions.has(key)
    )
      report(surface, name, "color", "an intent is called `color`");

    /* time */
    if (/delay|duration|timeout/i.test(name) || /Ms$/.test(name)) {
      if (!isNumberish(type)) report(surface, name, "time", "milliseconds, as a number");
      if (name === "delay") report(surface, name, "time", "say which: `openDelay` / `closeDelay`");
      else if (/^delay/.test(name) && /Duration$/.test(name))
        report(surface, name, "time", "a delay is `…Delay`");
      else if (/Ms$|[Tt]imeout$/.test(name))
        report(surface, name, "time", "`…Delay` or `…Duration`");
      else if (/delay/i.test(name) && !/Delay$|Duration$/.test(name))
        report(surface, name, "time", "`…Delay`");
      else if (/duration/i.test(name) && !/(^d|D)uration$/.test(name))
        report(surface, name, "time", "`…Duration`");
    }
  }

  /* state, across runtimes: a React type that matches a Core controller names its state alike. */
  if (coreStates !== undefined) {
    for (const name of names) {
      const changed = /^on([A-Z]\w*)Change$/.exec(name);
      const defaulted = /^default([A-Z]\w*)$/.exec(name);
      const state = changed ? lower(changed[1]) : defaulted ? lower(defaulted[1]) : undefined;
      if (state === undefined) continue;
      if (!coreStates.all.has(name) && !stateExceptions.has(`${surface}.${name}`))
        report(
          surface,
          name,
          "state",
          `Core's ${coreStates.name} has no \`${name}\`: name the state as Core does`,
        );
    }
    for (const state of coreStates.states) {
      const change = `on${upper(state)}Change`;
      if (names.has(change) && !names.has(state) && !names.has(`default${upper(state)}`)) continue; // notify only
      if (stateExceptions.has(`${surface}.${state}`)) continue;
      if (!names.has(change) && (names.has(state) || names.has(`default${upper(state)}`)))
        report(surface, state, "state", `reports \`${state}\` without Core's \`${change}\``);
    }
    for (const name of names) {
      // A value-like prop Core names otherwise (`rangeValue` for Core's `range`).
      if (/Value$/.test(name) && name !== "value" && !coreStates.all.has(name)) {
        const candidate = name.slice(0, -"Value".length);
        if (coreStates.states.has(candidate))
          report(surface, name, "state", `Core calls it \`${candidate}\``);
      }
    }
  }
}

/* ---------------------------------------------------------------------------------------------
 * Core: the specification's controllers and option names, typed by Core's declarations.
 * ------------------------------------------------------------------------------------------- */

const specSource = readFileSync(join(core, "src", "spec", "spec.generated.ts"), "utf8");
const { outputText } = ts.transpileModule(specSource, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const { componentSpecs } = await import(
  `data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`
);

// Core's controllers: `@weiui/core/controllers` and `@weiui/core/ai`.
const coreProgram = load(join(core, "tsconfig.json"), [
  join(core, "src", "controllers.ts"),
  join(core, "src", "ai", "index.ts"),
]);
const coreExports = new Map(
  coreProgram.files.flatMap((file) =>
    coreProgram.checker
      .getExportsOfModule(
        coreProgram.checker.getSymbolAtLocation(coreProgram.program.getSourceFile(file)),
      )
      .map((symbol) => [symbol.getName(), symbol]),
  ),
);

/** Core's state names per controller, for the React types that match one. */
const coreStateNames = new Map();

for (const spec of componentSpecs) {
  const factory = coreExports.get(spec.factory);
  if (factory === undefined) {
    problems.push(
      `core:${spec.name}: the specification names ${spec.factory}, which Core does not export`,
    );
    continue;
  }
  const target =
    factory.flags & ts.SymbolFlags.Alias ? coreProgram.checker.getAliasedSymbol(factory) : factory;
  const [signature] = coreProgram.checker.getTypeOfSymbol(target).getCallSignatures();
  const parameter = signature?.parameters[0];
  const optionsType =
    parameter &&
    coreProgram.checker.getNonNullableType(coreProgram.checker.getTypeOfSymbol(parameter));
  const props = spec.options.map((option) => {
    const symbol = optionsType?.getProperty(option.name);
    return {
      name: option.name,
      type: symbol
        ? coreProgram.checker.getTypeOfSymbol(symbol)
        : coreProgram.checker.getUnknownType(),
    };
  });
  checkSurface(`core:${spec.name}`, props, coreProgram.checker, undefined);
  const all = new Set(spec.options.map((option) => option.name));
  const states = new Set();
  for (const name of all) {
    const changed = /^on([A-Z]\w*)Change$/.exec(name);
    if (changed) states.add(changed[1][0].toLowerCase() + changed[1].slice(1));
    const defaulted = /^default([A-Z]\w*)$/.exec(name);
    if (defaulted) states.add(defaulted[1][0].toLowerCase() + defaulted[1].slice(1));
  }
  coreStateNames.set(spec.name.toLowerCase(), { name: spec.name, all, states });
}

/* ---------------------------------------------------------------------------------------------
 * React: every exported `…Props` and `Use…Options` of every entry point, own props only.
 * ------------------------------------------------------------------------------------------- */

const reactManifest = JSON.parse(readFileSync(join(react, "package.json"), "utf8"));
/** Each entry point's source and its label: `react` for the root, `react/headless`… */
const reactEntries = Object.entries(reactManifest.exports).map(([key, entry]) => ({
  label: key === "." ? "react" : `react${key.slice(1)}`,
  file: join(react, entry.types.replace("./dist/", "src/").replace(/\.d\.ts$/, ".ts")),
}));
const reactProgram = load(
  join(react, "tsconfig.json"),
  reactEntries.map((entry) => entry.file),
);
const { checker } = reactProgram;
const seenTypes = new Set();

/** The Core controller a React type matches, by name: `SelectProps`, `UseSelectOptions` → Select. */
function coreMatchOf(typeName) {
  const base = /^Use(\w+)Options$/.exec(typeName)?.[1] ?? /^(\w+)Props$/.exec(typeName)?.[1];
  return base === undefined ? undefined : coreStateNames.get(base.toLowerCase());
}

for (const [index, file] of reactProgram.files.entries()) {
  const { label } = reactEntries[index];
  const source = reactProgram.program.getSourceFile(file);
  if (source === undefined) throw new Error(`cannot read ${file}`);
  const module = checker.getSymbolAtLocation(source);
  for (const exported of checker.getExportsOfModule(module)) {
    const typeName = exported.getName();
    if (!/(Props|^Use\w+Options)$/.test(typeName)) continue;
    const symbol =
      exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
    if (!(symbol.flags & (ts.SymbolFlags.Interface | ts.SymbolFlags.TypeAlias))) continue;
    if (seenTypes.has(symbol)) continue;
    seenTypes.add(symbol);
    const declared = checker.getDeclaredTypeOfSymbol(symbol);
    const props = [];
    for (const property of checker.getPropertiesOfType(declared)) {
      const declarations = property.getDeclarations() ?? [];
      // The platform's own props (React's DOM attributes) pass through with the platform's names.
      if (
        declarations.every((declaration) =>
          /node_modules/.test(declaration.getSourceFile().fileName),
        )
      )
        continue;
      if (property.getName().startsWith("_")) continue; // internal plumbing, not documented
      props.push({
        name: property.getName(),
        type: checker.getTypeOfSymbolAtLocation(property, declarations[0]),
      });
    }
    checkSurface(`${label}:${typeName}`, props, checker, coreMatchOf(typeName));
  }
}

if (problems.length > 0) {
  console.error(`API naming: ${problems.length} violation(s)\n`);
  for (const problem of problems.sort()) console.error(`  ${problem}`);
  console.error(
    "\nRename the prop (and run `weiui migrate` on the docs and fixtures), or, for a genuine\nexception, add it with its reason to an allow-list in scripts/check-api-consistency.mjs.",
  );
  process.exit(1);
}
console.log(
  `API naming: ${componentSpecs.length} Core controllers and ${seenTypes.size} React types follow the rules.`,
);
