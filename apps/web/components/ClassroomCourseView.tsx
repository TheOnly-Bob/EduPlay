"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  ExternalLink,
  FileText,
  Link2,
  Megaphone,
  Youtube,
} from "lucide-react";
import type {
  ClassroomAnnouncement,
  ClassroomAttachment,
  ClassroomCourse,
  ClassroomMaterial,
} from "@/lib/classroom";

interface ClassroomCourseViewProps {
  course: ClassroomCourse;
  materials: ClassroomMaterial[];
  announcements: ClassroomAnnouncement[];
}

type Tab = "materials" | "announcements";

function formatDate(value?: string, withTime = false): string | null {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;

  return parsed.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

function AttachmentIcon({ kind }: { kind: ClassroomAttachment["kind"] }) {
  switch (kind) {
    case "youtube":
      return <Youtube className="h-4 w-4" />;
    case "drive":
      return <FileText className="h-4 w-4" />;
    default:
      return <Link2 className="h-4 w-4" />;
  }
}

function AttachmentChips({
  attachments,
}: {
  attachments: ClassroomAttachment[];
}) {
  if (attachments.length === 0) return null;

  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {attachments.map((attachment, index) => (
        <a
          key={`${attachment.url}-${index}`}
          href={attachment.url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex max-w-full items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
        >
          <AttachmentIcon kind={attachment.kind} />
          <span className="max-w-[220px] truncate">{attachment.title}</span>
        </a>
      ))}
    </div>
  );
}

export default function ClassroomCourseView({
  course,
  materials,
  announcements,
}: ClassroomCourseViewProps) {
  const [tab, setTab] = useState<Tab>(
    materials.length > 0 || announcements.length === 0
      ? "materials"
      : "announcements"
  );

  const tabs: Array<{ id: Tab; label: string; count: number }> = [
    { id: "materials", label: "Supports de cours", count: materials.length },
    { id: "announcements", label: "Annonces", count: announcements.length },
  ];

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <Link
        href="/subjects"
        className="inline-flex items-center gap-2 text-sm font-bold text-slate-500 transition hover:text-indigo-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Retour à mes classes
      </Link>

      <header className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-slate-950 via-indigo-950 to-violet-950 px-6 py-8 text-white shadow-xl sm:px-10 sm:py-10">
        <div className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full bg-indigo-500/25 blur-3xl" />
        <div className="relative">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-[0.16em] text-indigo-100">
            <BookOpen className="h-4 w-4 text-amber-300" />
            Google Classroom
          </div>
          <h1 className="text-3xl font-black leading-tight tracking-tight sm:text-4xl">
            {course.name}
          </h1>
          {course.section && (
            <p className="mt-2 text-base font-bold text-indigo-100">
              {course.section}
            </p>
          )}
          {(course.descriptionHeading || course.description) && (
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-indigo-100">
              {course.descriptionHeading || course.description}
            </p>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            {course.room && (
              <span className="rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-sm font-bold text-white">
                Salle {course.room}
              </span>
            )}
            <span className="rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-sm font-bold text-white">
              {materials.length} support{materials.length === 1 ? "" : "s"}
            </span>
            <span className="rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-sm font-bold text-white">
              {announcements.length} annonce{announcements.length === 1 ? "" : "s"}
            </span>
            {course.alternateLink && (
              <a
                href={course.alternateLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-sm font-bold text-white transition hover:bg-white/20"
              >
                Ouvrir dans Classroom
                <ExternalLink className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>
      </header>

      <div className="flex gap-2 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
        {tabs.map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id)}
            aria-pressed={tab === item.id}
            className={`flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-bold transition ${
              tab === item.id
                ? "bg-indigo-600 text-white shadow-soft"
                : "text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"
            }`}
          >
            {item.id === "materials" ? (
              <BookOpen className="h-4 w-4" />
            ) : (
              <Megaphone className="h-4 w-4" />
            )}
            {item.label} ({item.count})
          </button>
        ))}
      </div>

      {tab === "materials" && (
        <section className="space-y-4">
          {materials.length === 0 ? (
            <div className="rounded-3xl border border-slate-200 bg-white py-14 text-center">
              <BookOpen className="mx-auto mb-3 h-11 w-11 text-slate-300" />
              <h3 className="text-lg font-bold text-slate-800">
                Aucun support de cours
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
                Cette classe n&apos;a pas encore de supports publiés dans
                l&apos;onglet « Cours » de Classroom.
              </p>
            </div>
          ) : (
            materials.map((material) => {
              const date = formatDate(
                material.updateTime || material.creationTime
              );

              return (
                <article
                  key={material.id}
                  className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-slate-300 hover:shadow-md sm:p-7"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <h3 className="text-lg font-black tracking-tight text-slate-900 sm:text-xl">
                      {material.title}
                    </h3>
                    {date && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500">
                        <CalendarDays className="h-3.5 w-3.5" />
                        {date}
                      </span>
                    )}
                  </div>

                  {material.description && (
                    <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600 sm:text-base">
                      {material.description}
                    </p>
                  )}

                  <AttachmentChips attachments={material.attachments} />

                  {material.alternateLink && (
                    <a
                      href={material.alternateLink}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 hover:text-indigo-900"
                    >
                      Voir dans Classroom
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </article>
              );
            })
          )}
        </section>
      )}

      {tab === "announcements" && (
        <section className="space-y-4">
          {announcements.length === 0 ? (
            <div className="rounded-3xl border border-slate-200 bg-white py-14 text-center">
              <Megaphone className="mx-auto mb-3 h-11 w-11 text-slate-300" />
              <h3 className="text-lg font-bold text-slate-800">
                Aucune annonce
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
                Les annonces publiées par le professeur apparaîtront ici.
              </p>
            </div>
          ) : (
            announcements.map((announcement) => {
              const date = formatDate(
                announcement.creationTime || announcement.updateTime,
                true
              );

              return (
                <article
                  key={announcement.id}
                  className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-slate-300 hover:shadow-md sm:p-7"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <span className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-800">
                      <Megaphone className="h-3.5 w-3.5" />
                      Annonce
                    </span>
                    {date && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500">
                        <CalendarDays className="h-3.5 w-3.5" />
                        {date}
                      </span>
                    )}
                  </div>

                  <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-700 sm:text-base">
                    {announcement.text}
                  </p>

                  <AttachmentChips attachments={announcement.attachments} />

                  {announcement.alternateLink && (
                    <a
                      href={announcement.alternateLink}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 hover:text-indigo-900"
                    >
                      Voir dans Classroom
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </article>
              );
            })
          )}
        </section>
      )}
    </div>
  );
}
