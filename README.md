# EduPlay

interactive learning app that helps students understand lessons through text, images, audio, video, and quizzes, with results shown at the end

## Google Classroom integration

EduPlay can read your classes **directly from Google Classroom** instead of the
bundled demo catalogue:

- **Courses** — every active class you belong to (name, section, room, state)
- **Classwork materials** — the supports posted by the teacher (Drive files,
  YouTube videos, links, Forms)
- **Announcements** — the class stream, newest first

Access is **read-only**: EduPlay never modifies anything in your Google account.
The app login itself stays the demo account (`student` / `eduplay123`); Google is
only used as the data source.

### Setup

Full click-by-click guide: **[SETUP-GOOGLE.md](./SETUP-GOOGLE.md)** (about 5 minutes).

Short version:

1. In Google Cloud Console: create a project, enable **Google Classroom API**,
   configure the OAuth consent screen (External + Testing, add your account as a
   test user), then create a **Web application** OAuth client with the redirect
   URI `http://localhost:3000/api/auth/google/callback`.
2. Copy the env template and fill in your credentials:

   ```bash
   cd apps/web
   cp .env.local.example .env.local
   ```

   ```env
   GOOGLE_CLIENT_ID=...apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=...
   GOOGLE_REDIRECT_URI=http://localhost:3000/api/auth/google/callback
   ```

3. `npm run dev` → log in → **Matières** → *Continuer avec Google*.

Until the credentials are set, the app keeps working with the demo catalogue and
shows a "Configuration requise" notice.

### Routes added by the integration

| Route | Purpose |
|---|---|
| `GET /api/auth/google` | Starts the OAuth flow (sets an anti-CSRF `state` cookie) |
| `GET /api/auth/google/callback` | Exchanges the code, stores tokens in an httpOnly cookie |
| `POST /api/auth/google/disconnect` | Forgets the stored Google tokens |
| `GET /subjects` | Classroom courses when connected, demo catalogue otherwise |
| `GET /subjects?view=demo` | Forces the bundled demo catalogue |
| `GET /classroom/[courseId]` | Course detail: materials + announcements |

Tokens live in an httpOnly cookie (there is no database); the access token is
refreshed automatically with the refresh token.

### Smoke test

With the app running:

```bash
node scripts/smoke-classroom.mjs
```

Checks the demo login, middleware protection, OAuth entry point, demo mode,
OAuth error notices, broken/expired Google sessions and disconnection — without
needing real Google credentials. Use `BASE_URL=http://localhost:3001` to target
another port.

## Demo Credentials

- **Username:** `student`
- **Password:** `eduplay123`

## How to Run

1. Navigate to the web application directory:

   ```bash
   cd apps/web
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Start the Next.js development server:

   ```bash
   npm run dev
   ```

4. Open your browser and go to:

   ```
   http://localhost:3000
   ```

> On Windows, `npm install` may fail with `EPERM` if the npm cache is outside the
> project. Redirect it inside the repo:
> `npm install --cache .npm-cache`.
