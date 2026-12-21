import { notFound } from "next/navigation";

/** Any address under `/zh` that is not a page: the 404 page, in Chinese. */
export default function Unmatched() {
  notFound();
}
