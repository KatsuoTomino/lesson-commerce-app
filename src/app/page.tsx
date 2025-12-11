import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getAllLessons } from "@/lib/lessons";
import Link from "next/link";

export default async function Home() {
  const lessons = await getAllLessons();

  return (
    <main className="w-full max-w-3xl mx-auto my-16 px-2">
      {lessons?.map((lesson) => (
        <Link href={`/${lesson.id}`} key={lesson.id}>
          <Card className="mb-4">
            <CardHeader>
              <CardTitle>{lesson.title}</CardTitle>
              <CardContent>
                {lesson.description || "No description"}
              </CardContent>
            </CardHeader>
          </Card>
        </Link>
      ))}
    </main>
  );
}
