import {
  type ComboboxController,
  type ComboboxOptions,
  createComboboxController,
  labelContains,
} from "./combobox";

/**
 * An autocomplete is Core's combobox, set as one behaves: it opens as the input takes focus,
 * shows the items whose label contains the text unless given a filter of its own, highlights the
 * best match as the text changes, and its arrow keys stop at the ends of the list. Each of these
 * can still be given otherwise.
 */
export type AutocompleteOptions = Omit<ComboboxOptions, "component">;

/** An autocomplete's controller: a combobox's. */
export type AutocompleteController = ComboboxController;

export function createAutocompleteController(options: AutocompleteOptions): AutocompleteController {
  const base = createComboboxController({
    ...options,
    component: "autocomplete",
    openOnFocus: options.openOnFocus ?? true,
    autoHighlight: options.autoHighlight ?? true,
    loop: options.loop ?? false,
    // A filter accessor that gives none (a runtime's prop left unset) leaves the usual one.
    filter: () => options.filter?.() ?? labelContains,
  });
  return {
    ...base,
    getItemProps: (index) => {
      const props = base.getItemProps(index);
      const highlighted = props.attributes?.["data-highlighted"] !== undefined;
      return {
        ...props,
        // "true", not semanticPart's empty value: the attribute's value is part of the contract.
        attributes: { ...props.attributes, "data-highlighted": highlighted ? "" : undefined },
      };
    },
  };
}
