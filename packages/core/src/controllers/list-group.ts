import { semanticPart, type WeiDOMProps } from "../dom";
import { createIds } from "../ids";
import { type Live, live } from "./shared";

export interface ListGroupOptions {
  /** Its ID, which the ID of its label is made from. */
  id: string;
  /** Whether a name stands over its items: it is then the name of their list. */
  labelled?: Live<boolean>;
}
/** A group of items holds no state: this is a controller for the parts it describes. */
export interface ListGroupController {
  getRootProps(): WeiDOMProps;
  getLabelProps(): WeiDOMProps;
  /** What holds the items: their list. */
  getItemsProps(): WeiDOMProps;
}

const COMPONENT = "list-group";

/** Items that belong together, a list under one name. */
export function createListGroupController(options: ListGroupOptions): ListGroupController {
  const label = createIds(COMPONENT, options.id).part("label");
  return {
    getRootProps: () => ({ attributes: semanticPart(COMPONENT, "root") }),
    getLabelProps: () => ({ attributes: { ...semanticPart(COMPONENT, "label"), id: label } }),
    getItemsProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "items"),
        role: "list",
        "aria-labelledby": live(options.labelled ?? false) ? label : undefined,
      },
    }),
  };
}
