# Connecting EduPlay to Google Classroom

EduPlay reads your courses **directly from Google Classroom**: the list of your
classes, their classwork materials (Drive files, YouTube videos, links) and their
announcements. Login stays the demo account (`student` / `eduplay123`) — Google is
only used to supply the data.

The integration is **read-only**: nothing in your Google account is ever modified.

> **Heads up — Google redesigned this part of the console.** The old
> *APIs & Services → OAuth consent screen* screen no longer exists. It is now
> **Google Auth Platform**, split into tabs: *Overview, Branding, Audience,
> Clients, Data Access, Verification Center*. The steps below use the new UI and
> give a direct link for each one, so you can skip the menus entirely.

---

## 1. Create the Google Cloud project

1. Go to <https://console.cloud.google.com/>.
2. Top left, open the project selector → **New project**
   (or go straight to <https://console.cloud.google.com/projectcreate>).
3. Name it `EduPlay` (anything works), then **Create**.
4. Make sure the new project is selected in the project selector — every step
   below applies to *that* project.

## 2. Enable the Classroom API

Direct link: <https://console.cloud.google.com/apis/library/classroom.googleapis.com>

Click **Enable**.

(Manual path: Menu → **APIs & Services** → **Library** → search *Google Classroom API*.)

## 3. Create the OAuth app (Branding)

Direct link: <https://console.cloud.google.com/auth/branding>

- If you see **“Google Auth Platform not configured yet”**, click **Get started**
  and fill the wizard:
  - **App name**: `EduPlay`
  - **User support email**: your Gmail address
  - **Audience**: **External**
  - **Contact information**: your Gmail address
  - Accept the policy → **Create**
- If the app already exists, just check the **App name** and support email.

You land on **Google Auth Platform → Overview**. The tabs you need from here on
are *Audience*, *Data Access* and *Clients*.

## 4. Add yourself as a test user (Audience)

Direct link: <https://console.cloud.google.com/auth/audience>

1. In **Test users**, click **Add users**.
2. Enter **your Gmail address** (the account that has the classes) → **Save**.

> ⚠️ While the app stays in **Testing** mode, only accounts listed here can sign in.

## 5. Add the scopes (Data Access)

Direct link: <https://console.cloud.google.com/auth/data-access>

This is the page that replaced the old “Scopes” step of the consent screen.

1. Scroll to **Scopes for Google APIs** → click **Add or remove scopes**.
2. In the side panel, use **Manually add scopes** (bottom of the panel) and paste
   each of these three URLs, clicking **Add to table** after each:

   ```
   https://www.googleapis.com/auth/classroom.courses.readonly
   https://www.googleapis.com/auth/classroom.courseworkmaterials.readonly
   https://www.googleapis.com/auth/classroom.announcements.readonly
   ```

   (You can also filter the list on `classroom` and tick them — same result.)
3. Click **Update** at the bottom of the panel.
4. Click **Save** on the page. **Nothing is stored until you save.**

You should now see **3 scopes** listed under *Scopes for Google APIs*.

`openid`, `email` and `profile` do **not** need adding — they are basic identity
scopes handled automatically by the OAuth flow.

## 6. Create the OAuth client ID (Clients)

Direct link: <https://console.cloud.google.com/auth/clients>

1. **Create client** (top of the page).
2. Application type: **Web application**.
3. Name: `EduPlay Web`.
4. **Authorized redirect URIs** → **Add URI**:
   ```
   http://localhost:3000/api/auth/google/callback
   ```
   > Deploying to Vercel too? Also add:
   > `https://<your-domain>.vercel.app/api/auth/google/callback`
5. **Create** → a dialog shows the **Client ID** and **Client secret**. Copy both.

## 7. Set the environment variables

In `apps/web/`, create the file `.env.local` (a copy of `.env.local.example`):

```bash
cd apps/web
cp .env.local.example .env.local
```

> Windows PowerShell: `Copy-Item .env.local.example .env.local`

Then fill it in:

```env
GOOGLE_CLIENT_ID=1234567890-abcdef.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-xxxxxxxxxxxxxxxxxxxx
GOOGLE_REDIRECT_URI=http://localhost:3000/api/auth/google/callback
```

## 8. Run and connect

```bash
npm run dev
```

1. Open <http://localhost:3000> and log in with `student` / `eduplay123`.
2. On the **Matières** page, click **Continuer avec Google**.
3. Pick the Google account that holds your classes.
4. Accept the read-only permissions.
5. You are redirected back to `/subjects`, which now shows **your real classes**.

Click a class to see its **classwork materials** and **announcements**.

> The app's interface is in French: the button is *Continuer avec Google*
> (the one with the Google logo). The demo catalogue stays available at
> `/subjects?view=demo`.

---

## Behaviour / architecture

| Item | Detail |
|---|---|
| OAuth routes | `/api/auth/google` → `/api/auth/google/callback` |
| Token storage | httpOnly cookie `eduplay_google` (no database) |
| Refresh | Automatic via the refresh token when the access token expires (1 h) |
| Disconnect | "Déconnecter Classroom" button → `POST /api/auth/google/disconnect` |
| Demo catalogue | Always reachable at `/subjects?view=demo` |
| Data reading | `lib/classroom.ts` (courses, courseWorkMaterials, announcements) |

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| You can't find **OAuth consent screen** | It was renamed | Use **Google Auth Platform** → *Branding / Audience / Data Access* |
| You can't find the **Scopes** step | It is now **Data Access** | <https://console.cloud.google.com/auth/data-access> |
| `redirect_uri_mismatch` | The registered URI doesn't match exactly | Check it in *Clients*, **including the port and with no trailing `/`** |
| `access_denied` | Account not listed as a test user | Add the address under *Audience → Test users* |
| **403 `PERMISSION_DENIED`** after authorizing | `@gmail.com` account without Classroom API access | Known API limit: it targets **Google Workspace for Education** accounts. Try the school account. |
| Empty list even though you have courses | Archived classes, or the wrong account | Reconnect with the right account; only `ACTIVE` classes are listed |
| Disconnected after ~7 days | In *Testing* mode Google expires refresh tokens after 7 days | Reconnect; for long-term use, publish the app (OAuth verification) |
| `Identifiants Google manquants` (missing credentials) | `.env.local` missing or server not restarted | Create the file, then **restart** `npm run dev` |

## About personal Gmail accounts

The Google Classroom API was designed for **Google Workspace for Education**
accounts. With a `@gmail.com` account:

- the OAuth authorization **succeeds** (the consent screen appears);
- but the `courses.list` call can return **403 PERMISSION_DENIED** depending on the account.

In that case EduPlay shows an explicit error message together with the checks to
perform. If you hit this, you have two options:

1. use the school account issued by your institution;
2. make sure your Gmail account is actually **enrolled in classes** (a personal
   account can attend classes created by a teacher, even outside Workspace).
