import chapter00 from "./00";
import chapter01 from "./01";
import chapter02 from "./02";

import type { BookChapter } from "../types";

export const chapters: readonly BookChapter[] = [chapter00, chapter01, chapter02];

export function getChapter(slug: string): BookChapter | undefined {
  return chapters.find((item) => item.slug === slug);
}
