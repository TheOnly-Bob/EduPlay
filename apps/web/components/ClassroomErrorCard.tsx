import Link from "next/link";
import { AlertTriangle, ArrowRight, BookOpen, RefreshCw } from "lucide-react";

interface ClassroomErrorCardProps {
  title: string;
  message: string;
  /** Raw technical detail from Google, shown in a collapsible block. */
  detail?: string;
  /** Show troubleshooting hints (typical for 403 / permission errors). */
  showHints?: boolean;
}

export default function ClassroomErrorCard({
  title,
  message,
  detail,
  showHints = true,
}: ClassroomErrorCardProps) {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 pt-8 sm:px-6 sm:pt-10 lg:px-8">
      <section className="overflow-hidden rounded-[2rem] border border-red-200 bg-white shadow-sm">
        <div className="flex items-start gap-4 border-b border-red-100 bg-gradient-to-r from-red-50 to-orange-50 p-6 sm:p-8">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-red-100 text-red-600">
            <AlertTriangle className="h-6 w-6" />
          </span>
          <div>
            <h1 className="text-xl font-black tracking-tight text-slate-900 sm:text-2xl">
              {title}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-700 sm:text-base">
              {message}
            </p>
          </div>
        </div>

        {showHints && (
          <div className="p-6 sm:p-8">
            <p className="text-sm font-extrabold uppercase tracking-[0.14em] text-slate-500">
              À vérifier
            </p>
            <ul className="mt-3 space-y-2 text-sm leading-relaxed text-slate-600">
              <li className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400" />
                <span>
                  L&apos;API <strong>Google Classroom</strong> est bien activée
                  dans le projet Google Cloud associé à vos identifiants OAuth.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400" />
                <span>
                  Votre adresse e-mail est ajoutée comme{" "}
                  <strong>utilisateur test</strong> dans l&apos;écran de
                  consentement OAuth (mode « Testing »).
                </span>
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400" />
                <span>
                  Le compte Google choisi possède bien des classes Classroom
                  actives (un compte personnel doit être inscrit à au moins une
                  classe).
                </span>
              </li>
            </ul>

            {detail && (
              <details className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <summary className="cursor-pointer text-xs font-bold text-slate-600">
                  Détail technique renvoyé par Google
                </summary>
                <pre className="mt-2 overflow-x-auto whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-slate-700">
                  {detail}
                </pre>
              </details>
            )}

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/api/auth/google"
                prefetch={false}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-indigo-700"
              >
                <RefreshCw className="h-4 w-4" />
                Reconnecter Google
              </Link>
              <Link
                href="/subjects?view=demo"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-100"
              >
                <BookOpen className="h-4 w-4 text-indigo-600" />
                Continuer avec le catalogue démo
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
