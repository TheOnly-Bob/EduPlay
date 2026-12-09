import Link from "next/link";
import { BookOpen, ArrowLeft } from "lucide-react";
import { SUBJECTS } from "@/lib/content";
import SubjectsList from "@/components/SubjectsList";
import GoogleConnectCard, {
  type ConnectNotice,
} from "@/components/GoogleConnectCard";
import ClassroomCourses from "@/components/ClassroomCourses";
import ClassroomErrorCard from "@/components/ClassroomErrorCard";
import { ClassroomApiError, listCourses } from "@/lib/classroom";
import {
  getGoogleAccessToken,
  getGoogleAccount,
  isGoogleConfigured,
} from "@/lib/google";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;

interface SubjectsPageProps {
  searchParams?: SearchParams;
}

function single(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** Translates the ?google=... query produced by the OAuth callbacks. */
function buildNotice(status?: string, reason?: string): ConnectNotice | null {
  switch (status) {
    case "connected":
      return {
        tone: "success",
        title: "Google Classroom connecté",
        message: "Vos classes ont bien été récupérées depuis votre compte Google.",
      };
    case "denied":
      return {
        tone: "error",
        title: "Autorisation refusée",
        message:
          "Vous avez annulé la demande d'autorisation Google. Vous pouvez réessayer à tout moment.",
      };
    case "not_configured":
      return {
        tone: "error",
        title: "Identifiants Google manquants",
        message:
          "GOOGLE_CLIENT_ID et GOOGLE_CLIENT_SECRET ne sont pas définis dans apps/web/.env.local.",
      };
    case "state_mismatch":
      return {
        tone: "error",
        title: "Session OAuth invalide",
        message:
          "La vérification anti-CSRF a échoué (cookie d'état absent ou différent). Relancez la connexion.",
      };
    case "exchange_failed":
      return {
        tone: "error",
        title: "Échec de la connexion à Google",
        message: reason || "Google a refusé l'échange du code d'autorisation.",
      };
    case "expired":
      return {
        tone: "error",
        title: "Session Google expirée",
        message:
          "Reconnectez votre compte Google pour retrouver l'accès à vos classes.",
      };
    case "required":
      return {
        tone: "info",
        title: "Connexion requise",
        message: "Connectez Google Classroom pour ouvrir cette classe.",
      };
    default:
      return null;
  }
}

function DemoFallback({ banner }: { banner?: boolean }) {
  return (
    <div className="pb-4">
      {banner && (
        <div className="mx-auto w-full max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            <p className="inline-flex items-center gap-2 text-sm font-bold text-slate-600">
              <BookOpen className="h-4 w-4 text-indigo-600" />
              Vous consultez le catalogue de démonstration.
            </p>
            <Link
              href="/subjects"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-extrabold text-white transition hover:bg-indigo-700"
            >
              <ArrowLeft className="h-4 w-4" />
              Revenir à mes classes Classroom
            </Link>
          </div>
        </div>
      )}
      <SubjectsList subjects={SUBJECTS} />
    </div>
  );
}

export default async function SubjectsPage({ searchParams }: SubjectsPageProps) {
  const status = single(searchParams?.google);
  const reason = single(searchParams?.reason);
  const forceDemo = single(searchParams?.view) === "demo";
  const notice = buildNotice(status, reason);
  const configured = isGoogleConfigured();
  const account = getGoogleAccount();

  // Explicit demo mode: always show the local catalogue.
  if (forceDemo) {
    return <DemoFallback banner={account !== null} />;
  }

  // Not connected yet: show the connect prompt above the local catalogue.
  if (!account) {
    return (
      <div className="pb-4">
        <GoogleConnectCard configured={configured} notice={notice} />
        <SubjectsList subjects={SUBJECTS} />
      </div>
    );
  }

  const accessToken = await getGoogleAccessToken();

  if (!accessToken) {
    return (
      <div className="pb-4">
        <GoogleConnectCard
          configured={configured}
          notice={{
            tone: "error",
            title: "Impossible de joindre Google",
            message:
              "Votre session Google n'est plus valide et n'a pas pu être renouvelée. Reconnectez votre compte pour importer vos classes.",
          }}
        />
        <SubjectsList subjects={SUBJECTS} />
      </div>
    );
  }

  try {
    const courses = await listCourses(accessToken);

    return (
      <ClassroomCourses
        courses={courses}
        account={account}
        includeArchived={false}
      />
    );
  } catch (error) {
    const apiError = error instanceof ClassroomApiError ? error : null;

    const title = apiError?.isPermissionProblem
      ? "Google a refusé l'accès à Classroom"
      : "Impossible de charger vos classes";

    const message = apiError?.isPermissionProblem
      ? "Votre compte Google a bien autorisé EduPlay, mais Google Classroom a rejeté la requête. C'est le cas le plus fréquent avec un compte @gmail.com : l'API Classroom exige en général un compte Google Workspace for Education."
      : "Une erreur est survenue lors de l'appel à l'API Google Classroom. Vous pouvez réessayer ou vous reconnecter.";

    return (
      <div className="pb-4">
        <ClassroomErrorCard
          title={title}
          message={message}
          detail={
            apiError
              ? `HTTP ${apiError.status}${apiError.reason ? ` — ${apiError.reason}` : ""}\n${apiError.message}`
              : error instanceof Error
                ? error.message
                : undefined
          }
        />
        <SubjectsList subjects={SUBJECTS} />
      </div>
    );
  }
}
