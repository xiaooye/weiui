import { notFound } from "next/navigation";

/**
 * Any address no page or endpoint answers: the site's own 404 page, in this root layout. With one
 * root layout per language there is no layout above them for a top-level `not-found` to use.
 */
export default function Unmatched() {
  notFound();
}
