import type { Metadata } from "next";
import CourseDetail from "@/components/results/CourseDetail";
import { findHandler } from "@/lib/courses";

type Props = { params: Promise<{ courseId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { courseId } = await params;
  const course = findHandler(courseId);
  return { title: course ? `Tee times at ${course.name}` : "Tee times" };
}

export default async function Page({ params }: Props) {
  const { courseId } = await params;
  return <CourseDetail courseId={courseId} coordinates={findHandler(courseId)?.coordinates} />;
}
