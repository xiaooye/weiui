// The edge can claim /.well-known/search before a request reaches this Worker.
// Keep a first-party path with identical query, language and source semantics.
export { GET } from "../../../.well-known/search/route";

export const dynamic = "force-dynamic";
