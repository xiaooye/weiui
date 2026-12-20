// The final Custom Elements Manifest entries are the authority for HTML names.
function literals(type = "") {
  const alternatives = type
    .split("|")
    .map((item) => item.trim())
    .filter((item) => item !== "undefined");
  if (
    !alternatives.length ||
    !alternatives.every((item) => /^"[^"\\]*"$/.test(item) || /^-?\d+(?:\.\d+)?$/.test(item))
  )
    return [];
  return [...new Set(alternatives.map((item) => (item.startsWith('"') ? JSON.parse(item) : item)))];
}

function description(item) {
  const details = [item.description];
  if (item.type?.text) details.push(`Declared type: \`${item.type.text}\`.`);
  if (item.default !== undefined) details.push(`Declared default: \`${item.default}\`.`);
  return details.filter(Boolean).join("\n\n");
}

function eventDescriptions(element) {
  return element.events.map(
    (event) => `- \`${event.name}\` (${event.type?.text ?? "Event"}) — ${event.description ?? ""}`,
  );
}

export function editors(index, emit) {
  const elements = index.components.flatMap((component) =>
    component.element?.tagName ? [component.element] : [],
  );
  const attributes = elements.flatMap((element) => element.attributes);
  const eventCount = elements.reduce((sum, element) => sum + element.events.length, 0);
  const enums = attributes.filter((attribute) => literals(attribute.type?.text).length > 0);
  const enumCount = enums.reduce(
    (sum, attribute) => sum + literals(attribute.type?.text).length,
    0,
  );
  const absent = index.components
    .filter((component) => !component.element?.tagName)
    .map(({ name }) => name);
  emit("weiui.html-data.json", {
    version: 1.1,
    tags: elements.map((element) => ({
      name: element.tagName,
      description: {
        kind: "markdown",
        value: [
          element.description,
          ...(element.events.length
            ? ["**DOM events**\n\n" + eventDescriptions(element).join("\n")]
            : []),
        ]
          .filter(Boolean)
          .join("\n\n"),
      },
      attributes: element.attributes.map((attribute) => {
        const values = literals(attribute.type?.text);
        return {
          name: attribute.name,
          description: { kind: "markdown", value: description(attribute) },
          ...(values.length ? { values: values.map((name) => ({ name })) } : {}),
        };
      }),
    })),
  });
  emit("weiui.web-types.json", {
    $schema: "https://raw.githubusercontent.com/JetBrains/web-types/master/schema/web-types.json",
    name: index.package,
    version: index.version,
    "js-types-syntax": "typescript",
    "description-markup": "markdown",
    contributions: {
      html: {
        elements: elements.map((element) => ({
          name: element.tagName,
          description: element.description,
          attributes: element.attributes.map((attribute) => {
            const values = literals(attribute.type?.text);
            return {
              name: attribute.name,
              description: description(attribute),
              ...(values.length
                ? { value: { type: "enum" }, values: values.map((name) => ({ name })) }
                : {}),
            };
          }),
          ...(element.events.length
            ? {
                js: {
                  events: element.events.map((event) => ({
                    name: event.name,
                    description: event.description,
                    ...(event.type?.text ? { type: event.type.text } : {}),
                  })),
                },
              }
            : {}),
        })),
      },
    },
  });
  emit(
    "editors.md",
    `# HTML editor metadata\n\n${index.package} ${index.version} · source index ${index.fingerprint}\n\nCopy the two JSON files into your consuming project's \`editor-data/\` directory. Keep their toolkit version aligned with the installed library. These files augment editor assistance; load the runtime and CSS as described by the library separately.\n\n## VS Code\n\nAdd the path to your workspace's \`.vscode/settings.json\` (merge it with existing entries). Reload the window if the file is not picked up.\n\n\`\`\`json\n{\n  "html.customData": ["./editor-data/weiui.html-data.json"]\n}\n\`\`\`\n\nThe HTML data format supports tag, attribute and enumerated attribute value completions and descriptions. The format has no structured custom DOM event field; event names, declared types and descriptions are included in each tag's documentation. It does not add event-handler attributes. [Official format and supported language features](https://github.com/microsoft/vscode-html-languageservice/blob/main/docs/customData.md).\n\n## JetBrains\n\nAdd this entry to the consuming project's \`package.json\` (preserve existing web-types entries, if any).\n\n\`\`\`json\n{\n  "web-types": ["./editor-data/weiui.web-types.json"]\n}\n\`\`\`\n\nWeb Types describes HTML tags, their attributes and per-element DOM events in the JS namespace. Finite literal values use enum contributions. [Local setup and distribution](https://github.com/JetBrains/web-types#local-development-with-web-types), [supported language features](https://plugins.jetbrains.com/docs/intellij/polysymbols-integration.html), [schema](https://github.com/JetBrains/web-types/blob/master/schema/web-types.json).\n\n## Coverage and constraints\n\n- Both outputs describe ${elements.length} final custom element tags and ${attributes.length} attributes, with ${enums.length} finite literal attributes containing ${enumCount} values. ${eventCount} DOM events are included in VS Code tag documentation and as JetBrains event contributions.\n- Components without custom element declarations (${absent.join(", ") || "none"}) do not contribute HTML tags. No names are inferred from framework components or internal props.\n- Only explicit string and numeric literal types in the manifest contribute values. Named aliases, open-ended types, booleans, arrays and complex unions remain as declared-type documentation. No enum values are inferred from style classes.\n- No slot completions, TypeScript diagnostics, framework-specific event syntax or IDE/plugin version compatibility are guaranteed by these files. The official formats and documented capabilities were reviewed; interactive IDE completion has not been observed.\n`,
  );
}
