import { notFound, redirect } from "next/navigation";
import ClassroomCourseView from "@/components/ClassroomCourseView";
import ClassroomErrorCard from "@/components/ClassroomErrorCard";
import {
  ClassroomApiError,
  getCourse,
  listAnnouncements,
  listCourseMaterials,
} from "@/lib/classroom";
import { getGoogleAccessToken, getGoogleAccount } from "@/lib/google";

export const dynamic = "force-dynamic";

interface ClassroomCoursePageProps {
  params: {
    courseId: string;
  };
}

export default async function ClassroomCoursePage({
  params,
}: ClassroomCoursePageProps) {
  const account = getGoogleAccount();
  if (!account) redirect("/subjects?google=required");

  const accessToken = await getGoogleAccessToken();
  if (!accessToken) redirect("/subjects?google=expired");

  try {
    const [course, materials, announcements] = await Promise.all([
      getCourse(accessToken, params.courseId),
      listCourseMaterials(accessToken, params.courseId),
      listAnnouncements(accessToken, params.courseId),
    ]);

    return (
      <ClassroomCourseView
        course={course}
        materials={materials}
        announcements={announcements}
      />
    );
  } catch (error) {
    const apiError = error instanceof ClassroomApiError ? error : null;

    if (apiError?.status === 404) notFound();

    return (
      <ClassroomErrorCard
        title="Impossible d'ouvrir cette classe"
        message="Google Classroom n'a pas renvoyé les détails de ce cours. Il a peut-être été archivé ou supprimé, ou l'autorisation a expiré."
        detail={
          apiError
            ? `HTTP ${apiError.status}${apiError.reason ? ` — ${apiError.reason}` : ""}\n${apiError.message}`
            : error instanceof Error
              ? error.message
              : undefined
        }
      />
    );
  }
}
