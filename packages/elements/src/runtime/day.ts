/*
 * Days as attributes (`Family.dy`), for a family with a prop or model that is one: written as an
 * HTML date string (`2025-03-14`), as `<input type=date>` does, read as that day at midnight where
 * the page is.
 */
import type { Days } from "./element.js";

/** A day as an HTML date string, where the page is. */
export const dayText = (day: Date) =>
  `${String(day.getFullYear()).padStart(4, "0")}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;

export const days: Days = {
  p(raw) {
    const day = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim());
    return day ? new Date(Number(day[1]), Number(day[2]) - 1, Number(day[3])) : undefined;
  },
  t: (value) => (value instanceof Date ? dayText(value) : undefined),
};
