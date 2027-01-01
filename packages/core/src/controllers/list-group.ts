import { semanticPart, type WeiDOMProps } from "../dom";
import { createIds } from "../ids";
import { type Live, live } from "./shared";

export interface ListGroupOptions {
  /** Whether something is said under its items, which describes them. */
  described?: Live<boolean>;
  /** Its ID, which the ID of its label is made from. */
  id: string;
  /** Whether a name stands over its items: it is then the name of their list. */
  labelled?: Live<boolean>;
}
/** A group of items holds no state: this is a controller for the parts it describes. */
export interface ListGroupController {
  getRootProps(): WeiDOMProps;
  getLabelProps(): WeiDOMProps;
  /** What is said under the items: it describes their list. */
  getDescriptionProps(): WeiDOMProps;
  /** What holds the items: their list. */
  getItemsProps(): WeiDOMProps;
}

const COMPONENT = "list-group";

/** Items that belong together, a list under one name. */
export function createListGroupController(options: ListGroupOptions): ListGroupController {
  const ids = createIds(COMPONENT, options.id);
  const label = ids.part("label");
  const description = ids.part("description");
  return {
    getRootProps: () => ({ attributes: semanticPart(COMPONENT, "root") }),
    getLabelProps: () => ({ attributes: { ...semanticPart(COMPONENT, "label"), id: label } }),
    getDescriptionProps: () => ({
      attributes: { ...semanticPart(COMPONENT, "description"), id: description },
    }),
    getItemsProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "items"),
        role: "list",
        "aria-labelledby": live(options.labelled ?? false) ? label : undefined,
        "aria-describedby": live(options.described ?? false) ? description : undefined,
      },
    }),
  };
}
