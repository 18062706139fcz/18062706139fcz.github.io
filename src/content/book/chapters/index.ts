import chapter01 from "./01";
import chapter02 from "./02";
import chapter03 from "./03";
import chapter04 from "./04";
import chapter05 from "./05";
import chapter06 from "./06";
import chapter07 from "./07";
import chapter08 from "./08";
import chapter09 from "./09";
import chapter10 from "./10";

import type { BookChapter } from "../types";

export const chapters: readonly BookChapter[] = [
  chapter01,
  chapter02,
  chapter03,
  chapter04,
  chapter05,
  chapter06,
  chapter07,
  chapter08,
  chapter09,
  chapter10,
];

export function getChapter(slug: string): BookChapter | undefined {
  return chapters.find((item) => item.slug === slug);
}
