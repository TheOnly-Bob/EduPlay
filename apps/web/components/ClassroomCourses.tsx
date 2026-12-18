"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  ExternalLink,
  GraduationCap,
  LogOut,
  RefreshCw,
  Search,
  Users,
} from "lucide-react";
import type { ClassroomCourse } from "@/lib/classroom";
import type { GoogleAccount } from "@/lib/google";

interface ClassroomCoursesProps {
  courses: ClassroomCourse[];
  account: GoogleAccount;
  includeArchived: boolean;
}

const THEMES = [
  {
    icon: "bg-blue-50 text-blue-700",
    bar: "from-blue-500 to-indigo-500",
    tag: "bg-blue-50 text-blue-800",
    button: "bg-blue-600 hover:bg-blue-700",
  },
  {
    icon: "bg-emerald-50 text-emerald-700",
    bar: "from-emerald-400 to-teal-500",
    tag: "bg-emerald-50 text-emerald-800",
    button: "bg-emerald-600 hover:bg-emerald-700",
  },
  {
    icon: "bg-amber-50 text-amber-700",
    bar: "from-amber-400 to-orange-500",
    tag: "bg-amber-50 text-amber-800",
    button: "bg-amber-600 hover:bg-amber-700",
  },
  {
    icon: "bg-violet-50 text-violet-700",
    bar: "from-violet-500 to-fuchsia-500",
    tag: "bg-violet-50 text-violet-800",
    button: "bg-violet-600 hover:bg-violet-700",
  },
  {
    icon: "bg-sky-50 text-sky-700",
    bar: "from-sky-400 to-cyan-500",
    tag: "bg-sky-50 text-sky-800",
    button: "bg-sky-600 hover:bg-sky-700",
  },
  {
    icon: "bg-rose-50 text-rose-700",
    bar: "from-rose-400 to-pink-500",
    tag: "bg-rose-50 text-rose-800",
    button: "bg-rose-600 hover:bg-rose-700",
  },
];

function themeFor(courseId: string) {
  let hash = 0;
  for (let index = 0; index < courseId.length; index += 1) {
    hash = (hash * 31 + courseId.charCodeAt(index)) % 9973;
  }
  return THEMES[hash % THEMES.length];
}

function formatDate(value?: string): string | null {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function ClassroomCourses({
  courses,
  account,
  includeArchived,
}: ClassroomCoursesProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [disconnecting, setDisconnecting] = useState(false);

  const filteredCourses = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return courses;

    return courses.filter((course) =>
      [course.name, course.section, course.description, course.room]
        .filter(Boolean)
        .some((field) => (field as string).toLowerCase().includes(query))
    );
  }, [courses, searchQuery]);

  const handleDisconnect = async () => {
    try {
      setDisconnecting(true);
      await fetch("/api/auth/google/disconnect", { method: "POST" });
      router.refresh();
    } finally {
      setDisconnecting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-8 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-slate-950 via-indigo-950 to-violet-950 px-6 py-8 text-white shadow-xl sm:px-10 sm:py-11">
        <div className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full bg-indigo-500/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 left-1/3 h-72 w-72 rounded-full bg-emerald-400/10 blur-3xl" />

        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-3xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-[0.16em] text-indigo-100">
              <GraduationCap className="h-4 w-4 text-emerald-300" />
              Google Classroom connecté
            </div>
            <h1 className="text-3xl font-black leading-tight tracking-tight sm:text-4xl lg:text-5xl">
              Vos classes,{" "}
              <span className="bg-gradient-to-r from-emerald-200 to-teal-300 bg-clip-text text-transparent">
                en direct.
              </span>
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-indigo-100 sm:text-lg">
              EduPlay lit vos cours directement depuis Google Classroom : supports,
              vidéos et annonces de chaque classe sont toujours à jour.
            </p>

            <div className="mt-6 flex flex-wrap gap-2.5">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-sm font-bold text-white">
                <Users className="h-4 w-4 text-emerald-300" />
                {courses.length} classe{courses.length === 1 ? "" : "s"}{" "}
                {includeArchived ? "active(s) et archivée(s)" : "active(s)"}
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-sm font-bold text-white">
                <BookOpen className="h-4 w-4 text-amber-300" />
                Supports & annonces inclus
              </span>
            </div>
          </div>

          <div className="shrink-0 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-indigo-200">
              Compte connecté
            </p>
            <div className="mt-2 flex items-center gap-2.5">
              {account.picture ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={account.picture}
                  alt=""
                  className="h-9 w-9 rounded-full border border-white/20"
                />
              ) : (
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-sm font-black">
                  {(account.name || account.email || "G").charAt(0).toUpperCase()}
                </span>
              )}
              <span className="max-w-[190px] truncate text-sm font-bold">
                {account.email || account.name || "Compte Google"}
              </span>
            </div>
            <button
              onClick={handleDisconnect}
              disabled={disconnecting}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-bold text-white transition hover:bg-white/20 disabled:opacity-50"
            >
              {disconnecting ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <LogOut className="h-3.5 w-3.5" />
              )}
              {disconnecting ? "Déconnexion..." : "Déconnecter Classroom"}
            </button>
          </div>
        </div>
      </section>

      <section aria-labelledby="classroom-heading" className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-extrabold uppercase tracking-[0.16em] text-indigo-600">
              Mes classes
            </p>
            <h2
              id="classroom-heading"
              className="mt-1 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl"
            >
              Cours récupérés depuis Classroom
            </h2>
          </div>
          <span className="text-sm font-bold text-slate-500">
            {filteredCourses.length} résultat{filteredCourses.length === 1 ? "" : "s"}
          </span>
        </div>

        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-4">
          <div className="relative w-full sm:w-96">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              aria-label="Rechercher une classe"
              placeholder="Rechercher une classe, une section, une salle..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm font-medium text-slate-800 placeholder-slate-400 transition focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-100"
            />
          </div>
          <Link
            href="/api/auth/google"
            prefetch={false}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-100"
          >
            <RefreshCw className="h-4 w-4 text-slate-500" />
            Reconnecter / changer de compte
          </Link>
        </div>

        {filteredCourses.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-white py-16 text-center">
            <GraduationCap className="mx-auto mb-3 h-12 w-12 text-slate-300" />
            <h3 className="text-xl font-bold text-slate-800">
              Aucune classe trouvée
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
              {courses.length === 0
                ? "Ce compte Google n'est inscrit à aucune classe active. Si vos cours sont dans un autre compte, reconnectez-vous avec le bon compte."
                : "Aucune classe ne correspond à votre recherche."}
            </p>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="mt-4 rounded-xl bg-indigo-50 px-4 py-2 text-sm font-bold text-indigo-700"
              >
                Réinitialiser la recherche
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:gap-6">
            {filteredCourses.map((course) => {
              const theme = themeFor(course.id);
              const description =
                course.descriptionHeading || course.description || "";
              const updated = formatDate(course.updateTime);

              return (
                <article
                  key={course.id}
                  className="group relative flex min-h-[330px] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-xl"
                >
                  <div className={`h-1.5 bg-gradient-to-r ${theme.bar}`} />
                  <div className="flex flex-1 flex-col p-6 sm:p-7">
                    <div className="flex items-start justify-between gap-4">
                      <span
                        className={`flex h-14 w-14 items-center justify-center rounded-2xl ${theme.icon} transition-transform duration-300 group-hover:scale-105`}
                      >
                        <GraduationCap className="h-7 w-7" />
                      </span>
                      <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-extrabold text-emerald-800">
                        <span className="h-2 w-2 rounded-full bg-emerald-500" />
                        {course.courseState === "ARCHIVED" ? "Archivée" : "Active"}
                      </span>
                    </div>

                    <h3 className="mt-5 text-2xl font-black tracking-tight text-slate-900">
                      {course.name}
                    </h3>
                    {course.section && (
                      <p className="mt-1 text-sm font-bold text-slate-500">
                        {course.section}
                      </p>
                    )}

                    {description && (
                      <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                        {description}
                      </p>
                    )}

                    <div className="mt-4 flex flex-wrap gap-2">
                      {course.room && (
                        <span
                          className={`rounded-lg px-2.5 py-1.5 text-xs font-bold ${theme.tag}`}
                        >
                          Salle {course.room}
                        </span>
                      )}
                      {updated && (
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-bold text-slate-600">
                          Mise à jour le {updated}
                        </span>
                      )}
                    </div>

                    <div className="mt-auto flex items-center justify-between gap-3 border-t border-slate-100 pt-5">
                      <Link
                        href={`/classroom/${course.id}`}
                        className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-extrabold text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${theme.button}`}
                      >
                        Ouvrir la classe
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                      </Link>
                      {course.alternateLink && (
                        <a
                          href={course.alternateLink}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-indigo-700"
                        >
                          Classroom
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <aside className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-600 sm:p-6">
        <p className="max-w-2xl">
          Les classes proviennent de l&apos;API Google Classroom (lecture seule).
          EduPlay ne modifie rien dans votre compte.
        </p>
        <Link
          href="/subjects?view=demo"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-100"
        >
          <BookOpen className="h-4 w-4 text-indigo-600" />
          Voir le catalogue démo
        </Link>
      </aside>
    </div>
  );
}
