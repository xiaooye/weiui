/** The same folded W on the wordmark and the top plate. */
export const markPath = "M0 3h9l5 19L20 3h8l5.5 19L39 3h9L38 35h-9l-5-17-5.5 17h-9Z";

export function Mark() {
  return (
    <svg width="34" height="28" viewBox="0 0 48 38" aria-hidden="true" fill="currentColor">
      <path d={markPath} />
    </svg>
  );
}
