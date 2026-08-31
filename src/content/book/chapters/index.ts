import chapter00 from "./00";
import chapter01 from "./01";
import chapter02 from "./02";
import chapter03 from "./03";
import chapter04 from "./04";
import chapter05 from "./05";

import type { BookChapter } from "../types";

export const chapters: readonly BookChapter[] = [
  chapter00,
  chapter01,
  chapter02,
  chapter03,
  chapter04,
  chapter05,
];

export function getChapter(slug: string): BookChapter | undefined {
  return chapters.find((item) => item.slug === slug);
}
