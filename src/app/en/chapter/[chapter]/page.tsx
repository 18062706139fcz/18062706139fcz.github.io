import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { BookReader } from "@/components/book/book-reader";
import { chapters, getChapter } from "@/content/book/chapters";

type ChapterPageProps = {
  params: Promise<{ chapter: string }>;
};

export const dynamicParams = false;

export function generateStaticParams() {
  return chapters.map((chapter) => ({ chapter: chapter.slug }));
}

export async function generateMetadata({ params }: ChapterPageProps): Promise<Metadata> {
  const { chapter: slug } = await params;
  const chapter = getChapter(slug);
  if (!chapter) return {};
  return {
    title: `${chapter.slug} ${chapter.englishTitle}`,
    description: chapter.englishSummary,
  };
}

export default async function EnglishChapterPage({ params }: ChapterPageProps) {
  const { chapter: slug } = await params;
  const chapter = getChapter(slug);
  if (!chapter) notFound();
  return <BookReader chapter={chapter} language="en" />;
}
