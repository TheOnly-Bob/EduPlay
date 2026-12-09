/**
 * Minimal Google Classroom API client.
 *
 * Only the read-only endpoints EduPlay uses are implemented:
 *   - courses.list / courses.get
 *   - courses.courseWorkMaterials.list
 *   - courses.announcements.list
 *
 * Docs: https://developers.google.com/workspace/classroom/reference/rest
 */

const CLASSROOM_API = "https://classroom.googleapis.com/v1";

export interface ClassroomCourse {
  id: string;
  name: string;
  section?: string;
  descriptionHeading?: string;
  description?: string;
  room?: string;
  courseState: string;
  alternateLink?: string;
  creationTime?: string;
  updateTime?: string;
}

export type AttachmentKind = "drive" | "youtube" | "link" | "form" | "unknown";

export interface ClassroomAttachment {
  kind: AttachmentKind;
  title: string;
  url: string;
  thumbnailUrl?: string;
}

export interface ClassroomMaterial {
  id: string;
  title: string;
  description?: string;
  state?: string;
  alternateLink?: string;
  creationTime?: string;
  updateTime?: string;
  attachments: ClassroomAttachment[];
}

export interface ClassroomAnnouncement {
  id: string;
  text: string;
  state?: string;
  alternateLink?: string;
  creationTime?: string;
  updateTime?: string;
  attachments: ClassroomAttachment[];
}

export class ClassroomApiError extends Error {
  status: number;
  reason?: string;

  constructor(message: string, status: number, reason?: string) {
    super(message);
    this.name = "ClassroomApiError";
    this.status = status;
    this.reason = reason;
  }

  /** True when Google refuses the call because of the account/licensing type. */
  get isPermissionProblem(): boolean {
    return this.status === 401 || this.status === 403;
  }

  /** True when credentials expired and the user has to reconnect. */
  get isUnauthorized(): boolean {
    return this.status === 401;
  }
}

interface RawAttachment {
  driveFile?: {
    driveFile?: {
      id?: string;
      title?: string;
      alternateLink?: string;
      thumbnailUrl?: string;
    };
  };
  youtubeVideo?: {
    id?: string;
    title?: string;
    alternateLink?: string;
    thumbnailUrl?: string;
  };
  link?: { url?: string; title?: string; thumbnailUrl?: string };
  form?: { formUrl?: string; title?: string; thumbnailUrl?: string };
}

interface ListResponse<T> {
  courses?: T[];
  courseWorkMaterial?: T[];
  announcements?: T[];
  nextPageToken?: string;
  error?: {
    message?: string;
    status?: string;
    errors?: Array<{ reason?: string; message?: string }>;
  };
}

function mapAttachments(raw: unknown): ClassroomAttachment[] {
  if (!Array.isArray(raw)) return [];

  const attachments: ClassroomAttachment[] = [];

  for (const entry of raw as RawAttachment[]) {
    const drive = entry?.driveFile?.driveFile;
    if (drive?.id || drive?.alternateLink) {
      attachments.push({
        kind: "drive",
        title: drive.title || "Fichier Drive",
        url:
          drive.alternateLink ||
          `https://drive.google.com/file/d/${drive.id}/view`,
        thumbnailUrl: drive.thumbnailUrl,
      });
      continue;
    }

    const video = entry?.youtubeVideo;
    if (video?.id || video?.alternateLink) {
      attachments.push({
        kind: "youtube",
        title: video.title || "Vidéo YouTube",
        url:
          video.alternateLink ||
          `https://www.youtube.com/watch?v=${video.id}`,
        thumbnailUrl: video.thumbnailUrl,
      });
      continue;
    }

    const link = entry?.link;
    if (link?.url) {
      attachments.push({
        kind: "link",
        title: link.title || link.url,
        url: link.url,
        thumbnailUrl: link.thumbnailUrl,
      });
      continue;
    }

    const form = entry?.form;
    if (form?.formUrl) {
      attachments.push({
        kind: "form",
        title: form.title || "Formulaire Google",
        url: form.formUrl,
        thumbnailUrl: form.thumbnailUrl,
      });
      continue;
    }

    attachments.push({ kind: "unknown", title: "Pièce jointe", url: "" });
  }

  return attachments.filter((attachment) => attachment.url.length > 0);
}

async function classroomRequest<T>(
  path: string,
  accessToken: string,
  params?: Record<string, string>
): Promise<T> {
  const url = new URL(`${CLASSROOM_API}${path}`);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value) url.searchParams.set(key, value);
    }
  }

  let response: Response;
  try {
    response = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });
  } catch {
    throw new ClassroomApiError(
      "Impossible de joindre l'API Google Classroom (réseau).",
      0
    );
  }

  const payload = (await response.json().catch(() => ({}))) as ListResponse<T>;
  const apiError = payload?.error;

  if (!response.ok || apiError) {
    throw new ClassroomApiError(
      apiError?.message ||
        apiError?.errors?.[0]?.message ||
        `Google Classroom a renvoyé HTTP ${response.status}`,
      response.status,
      apiError?.errors?.[0]?.reason || apiError?.status
    );
  }

  return payload as T;
}

const MAX_PAGES = 20;

async function listAll<T>(
  path: string,
  accessToken: string,
  key: "courses" | "courseWorkMaterial" | "announcements",
  params?: Record<string, string>
): Promise<T[]> {
  const items: T[] = [];
  let pageToken: string | undefined;

  for (let page = 0; page < MAX_PAGES; page += 1) {
    const payload = await classroomRequest<ListResponse<T>>(path, accessToken, {
      ...params,
      pageToken: pageToken ?? "",
    });

    const pageItems = (payload[key] as T[] | undefined) ?? [];
    items.push(...pageItems);

    pageToken = payload.nextPageToken;
    if (!pageToken) break;
  }

  return items;
}

function byNewest<T extends { creationTime?: string; updateTime?: string }>(
  a: T,
  b: T
): number {
  const left = Date.parse(a.updateTime || a.creationTime || "") || 0;
  const right = Date.parse(b.updateTime || b.creationTime || "") || 0;
  return right - left;
}

/** Lists the courses the connected account is a member of. */
export async function listCourses(
  accessToken: string,
  options: { includeArchived?: boolean } = {}
): Promise<ClassroomCourse[]> {
  const courseStates = options.includeArchived
    ? "ACTIVE,ARCHIVED"
    : "ACTIVE";

  const courses = await listAll<ClassroomCourse>(
    "/courses",
    accessToken,
    "courses",
    { courseStates, pageSize: "100" }
  );

  return courses
    .filter((course) => Boolean(course?.id))
    .sort((a, b) => (a.name || "").localeCompare(b.name || "", "fr"));
}

export async function getCourse(
  accessToken: string,
  courseId: string
): Promise<ClassroomCourse> {
  return classroomRequest<ClassroomCourse>(
    `/courses/${encodeURIComponent(courseId)}`,
    accessToken
  );
}

/** Lists the "classwork materials" (supports de cours) posted in a course. */
export async function listCourseMaterials(
  accessToken: string,
  courseId: string
): Promise<ClassroomMaterial[]> {
  const materials = await listAll<ClassroomMaterial>(
    `/courses/${encodeURIComponent(courseId)}/courseWorkMaterials`,
    accessToken,
    "courseWorkMaterial",
    { pageSize: "100" }
  );

  return materials
    .map((material) => ({
      id: material.id,
      title: material.title || "Support sans titre",
      description: material.description,
      state: material.state,
      alternateLink: material.alternateLink,
      creationTime: material.creationTime,
      updateTime: material.updateTime,
      attachments: mapAttachments(
        (material as { materials?: unknown }).materials
      ),
    }))
    .filter((material) => material.state !== "DRAFT")
    .sort(byNewest);
}

/** Lists the announcements posted in a course. */
export async function listAnnouncements(
  accessToken: string,
  courseId: string
): Promise<ClassroomAnnouncement[]> {
  const announcements = await listAll<ClassroomAnnouncement>(
    `/courses/${encodeURIComponent(courseId)}/announcements`,
    accessToken,
    "announcements",
    { pageSize: "100", announcementStates: "PUBLISHED" }
  );

  return announcements
    .map((announcement) => ({
      id: announcement.id,
      text: announcement.text || "",
      state: announcement.state,
      alternateLink: announcement.alternateLink,
      creationTime: announcement.creationTime,
      updateTime: announcement.updateTime,
      attachments: mapAttachments(
        (announcement as { materials?: unknown }).materials
      ),
    }))
    .sort(byNewest);
}
