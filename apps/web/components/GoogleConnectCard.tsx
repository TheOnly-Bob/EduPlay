import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

export interface ConnectNotice {
  tone: "success" | "error" | "info";
  title: string;
  message: string;
}

interface GoogleConnectCardProps {
  configured: boolean;
  notice?: ConnectNotice | null;
}

const TONES = {
  success: {
    wrapper: "border-emerald-200 bg-emerald-50 text-emerald-900",
    icon: <CheckCircle2 className="h-5 w-5 text-emerald-600" />,
  },
  error: {
    wrapper: "border-red-200 bg-red-50 text-red-900",
    icon: <AlertTriangle className="h-5 w-5 text-red-600" />,
  },
  info: {
    wrapper: "border-indigo-200 bg-indigo-50 text-indigo-900",
    icon: <Sparkles className="h-5 w-5 text-indigo-600" />,
  },
} as const;

export default function GoogleConnectCard({
  configured,
  notice,
}: GoogleConnectCardProps) {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-4 px-4 pt-8 sm:px-6 sm:pt-10 lg:px-8">
      {notice && (
        <div
          role="status"
          className={`flex items-start gap-3 rounded-2xl border p-4 ${TONES[notice.tone].wrapper}`}
        >
          <span className="mt-0.5 shrink-0">{TONES[notice.tone].icon}</span>
          <div>
            <p className="text-sm font-extrabold">{notice.title}</p>
            <p className="mt-1 text-sm leading-relaxed opacity-90">
              {notice.message}
            </p>
          </div>
        </div>
      )}

      <section className="flex flex-col gap-5 rounded-3xl border border-indigo-200 bg-gradient-to-r from-indigo-50 via-white to-violet-50 p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-indigo-600 shadow-sm">
            <GraduationCap className="h-6 w-6" />
          </span>
          <div>
            <h2 className="text-lg font-black tracking-tight text-slate-900 sm:text-xl">
              Connectez votre compte Google Classroom
            </h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-600">
              Importez automatiquement vos classes, leurs supports de cours et
              leurs annonces. Accès en lecture seule, déconnexion en un clic.
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-bold text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                Lecture seule
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
                Rien n&apos;est modifié dans votre compte
              </span>
            </div>
          </div>
        </div>

        <div className="shrink-0">
          {configured ? (
            <a
              href="/api/auth/google"
              className="inline-flex w-full items-center justify-center gap-2.5 rounded-xl bg-slate-900 px-5 py-3.5 text-sm font-extrabold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-800 hover:shadow-md"
            >
              <GoogleMark />
              Continuer avec Google
              <ArrowRight className="h-4 w-4" />
            </a>
          ) : (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
              <p className="font-extrabold">Configuration requise</p>
              <p className="mt-1">
                Définissez{" "}
                <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[10px]">
                  GOOGLE_CLIENT_ID
                </code>{" "}
                et{" "}
                <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[10px]">
                  GOOGLE_CLIENT_SECRET
                </code>{" "}
                dans{" "}
                <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[10px]">
                  apps/web/.env.local
                </code>
                . Voir <span className="font-bold">SETUP-GOOGLE.md</span>.
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="h-4 w-4" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}
