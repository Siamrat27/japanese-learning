import Link from "next/link";
import { CourseForm } from "../course-form";

export default function NewCoursePage() {
  return (
    <div>
      <Link href="/admin/courses" className="text-sm text-muted hover:text-primary">
        ← คอร์สทั้งหมด
      </Link>
      <h1 className="mb-6 mt-2 text-2xl font-extrabold">สร้างคอร์สใหม่</h1>
      <CourseForm />
    </div>
  );
}
