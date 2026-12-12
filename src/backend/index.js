import "dotenv/config";
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import express from "express";
import helmet from "helmet";
import { pool } from "./db.js";
import { authenticate, issueToken, requireRoles } from "./auth.js";

const app = express();
const port = Number(process.env.PORT ?? 3000);
const asyncRoute = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

app.use(helmet());
app.use(express.json({ limit: "1mb" }));

function requiredString(value, field, maxLength = 10000) {
  if (typeof value !== "string" || !value.trim() || value.length > maxLength) {
    const error = new Error(`${field} must be a non-empty string of at most ${maxLength} characters`);
    error.status = 400;
    throw error;
  }
  return value.trim();
}

function passwordValue(value) {
  if (typeof value !== "string" || value.length < 1 || Buffer.byteLength(value, "utf8") > 72) {
    const error = new Error("password must be a non-empty string of at most 72 UTF-8 bytes");
    error.status = 400;
    throw error;
  }
  return value;
}

function optionalString(value, field, maxLength = 10000) {
  if (value === undefined || value === null || value === "") return null;
  return requiredString(value, field, maxLength);
}

function uuidParam(value, field = "id") {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)) {
    const error = new Error(`${field} must be a valid UUID`);
    error.status = 400;
    throw error;
  }
  return value;
}

function enumValue(value, allowed, field) {
  if (!allowed.includes(value)) {
    const error = new Error(`${field} must be one of: ${allowed.join(", ")}`);
    error.status = 400;
    throw error;
  }
  return value;
}

function validateClassColor(value) {
  if (typeof value !== "string") {
    const error = new Error("schedule.color must be a valid hex color");
    error.status = 400;
    throw error;
  }

  const cssPalette = {
    "var(--color-palette-39796c)": "39796c",
    "var(--color-palette-547e9a)": "547e9a",
    "var(--color-palette-a27837)": "a27837",
    "var(--color-palette-92739c)": "92739c",
    "var(--color-palette-638d79)": "638d79",
  };
  let hex = cssPalette[value.trim().toLowerCase()] ?? value.trim().replace(/^#/, "").toLowerCase();

  if (/^[0-9a-f]{3}$/i.test(hex)) {
    hex = hex.split("").map((char) => char + char).join("");
  }
  if (!/^[0-9a-f]{6}$/i.test(hex)) {
    const error = new Error("schedule.color must be a valid hex color");
    error.status = 400;
    throw error;
  }

  const channels = [0, 2, 4].map((offset) => parseInt(hex.slice(offset, offset + 2), 16) / 255);
  const linear = channels.map((channel) => channel <= 0.04045
    ? channel / 12.92
    : ((channel + 0.055) / 1.055) ** 2.4);
  const luminance = 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];

  if (luminance < 0.05 || luminance > 0.35) {
    const error = new Error("schedule.color must be neither too dark nor too bright");
    error.status = 400;
    throw error;
  }

  return `#${hex}`;
}

function googleDocUrl(value) {
  const url = optionalString(value, "googleDocUrl", 2000);
  if (url === null) return null;

  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    const error = new Error("googleDocUrl must be a Google Docs document URL");
    error.status = 400;
    throw error;
  }
  const match = parsed.pathname.match(/^\/document\/(?:u\/\d+\/)?d\/([A-Za-z0-9_-]+)(?:\/.*)?$/);
  if (parsed.protocol !== "https:" || parsed.hostname !== "docs.google.com" || !match) {
    const error = new Error("googleDocUrl must be a Google Docs document URL");
    error.status = 400;
    throw error;
  }
  return `https://docs.google.com/document/d/${match[1]}/edit`;
}

function safeUser(row) {
  const { password_hash: _passwordHash, ...user } = row;
  return user;
}

async function getCourse(courseId) {
  const result = await pool.query("SELECT * FROM courses WHERE id = $1", [courseId]);
  return result.rows[0];
}

async function ensureCourseJoinCodes() {
  const missingCodes = await pool.query("SELECT id FROM courses WHERE join_code IS NULL");
  for (const { id } of missingCodes.rows) {
    let assigned = false;
    for (let attempt = 0; attempt < 5 && !assigned; attempt += 1) {
      try {
        const result = await pool.query(
          "UPDATE courses SET join_code = $2 WHERE id = $1 AND join_code IS NULL RETURNING id",
          [id, randomBytes(5).toString("hex").toUpperCase()],
        );
        assigned = result.rowCount > 0;
        if (!assigned) {
          const current = await pool.query("SELECT join_code FROM courses WHERE id = $1", [id]);
          assigned = Boolean(current.rows[0]?.join_code);
        }
      } catch (error) {
        if (error.code !== "23505") throw error;
      }
    }
    if (!assigned) {
      throw new Error(`Could not assign a unique class code to course ${id}`);
    }
  }
}

async function canReadCourse(courseId, auth) {
  if (auth.role === "admin") return Boolean(await getCourse(courseId));
  if (auth.role === "teacher") {
    const result = await pool.query("SELECT 1 FROM courses WHERE id = $1 AND teacher_id = $2", [courseId, auth.sub]);
    return result.rowCount > 0;
  }
  const result = await pool.query(
    `SELECT 1 FROM enrollments
     WHERE course_id = $1 AND student_id = $2 AND status = 'enrolled'`,
    [courseId, auth.sub],
  );
  return result.rowCount > 0;
}

async function requireCourseStaff(courseId, auth) {
  const course = await getCourse(courseId);
  if (!course) return { error: { status: 404, message: "Course not found" } };
  if (auth.role !== "admin" && !(auth.role === "teacher" && course.teacher_id === auth.sub)) {
    return { error: { status: 403, message: "Course teacher or admin access required" } };
  }
  return { course };
}

app.get("/health", asyncRoute(async (_req, res) => {
  await pool.query("SELECT 1");
  res.json({ status: "ok" });
}));

app.post("/api/auth/register", asyncRoute(async (req, res) => {
  const name = requiredString(req.body?.name, "name", 200);
  const email = requiredString(req.body?.email, "email", 320).toLowerCase();
  const password = passwordValue(req.body?.password);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: "email must be valid" });
  }
  if (password.length < 12) {
    return res.status(400).json({ error: "password must be at least 12 characters" });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const result = await pool.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, 'student') RETURNING id, name, email, role, created_at`,
    [name, email, passwordHash],
  );
  const user = result.rows[0];
  res.status(201).json({ user, token: issueToken(user) });
}));

app.post("/api/auth/login", asyncRoute(async (req, res) => {
  const email = requiredString(req.body?.email, "email", 320).toLowerCase();
  const password = passwordValue(req.body?.password);
  const result = await pool.query("SELECT * FROM users WHERE lower(email) = $1", [email]);
  const user = result.rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: "Invalid email or password" });
  }
  res.json({ user: safeUser(user), token: issueToken(user) });
}));

app.use("/api", authenticate);

app.get("/api/me", asyncRoute(async (req, res) => {
  const result = await pool.query(
    "SELECT id, name, email, role, created_at FROM users WHERE id = $1",
    [req.auth.sub],
  );
  if (!result.rows[0]) return res.status(401).json({ error: "User no longer exists" });
  res.json({ user: result.rows[0] });
}));

app.get("/api/users", requireRoles("admin"), asyncRoute(async (_req, res) => {
  const result = await pool.query("SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC");
  res.json({ users: result.rows });
}));

app.post("/api/users", requireRoles("admin"), asyncRoute(async (req, res) => {
  const name = requiredString(req.body?.name, "name", 200);
  const email = requiredString(req.body?.email, "email", 320).toLowerCase();
  const password = passwordValue(req.body?.password);
  const role = enumValue(req.body?.role, ["student", "teacher", "admin"], "role");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: "email must be valid" });
  }
  if (password.length < 12) {
    return res.status(400).json({ error: "password must be at least 12 characters" });
  }
  const result = await pool.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, $4) RETURNING id, name, email, role, created_at`,
    [name, email, await bcrypt.hash(password, 12), role],
  );
  res.status(201).json({ user: result.rows[0] });
}));

app.get("/api/courses", asyncRoute(async (req, res) => {
  await ensureCourseJoinCodes();
  let result;
  if (req.auth.role === "admin") {
    result = await pool.query("SELECT * FROM courses ORDER BY created_at DESC");
  } else if (req.auth.role === "teacher") {
    result = await pool.query("SELECT * FROM courses WHERE teacher_id = $1 ORDER BY created_at DESC", [req.auth.sub]);
  } else {
    result = await pool.query(
      `SELECT c.* FROM courses c
       JOIN enrollments e ON e.course_id = c.id
       WHERE e.student_id = $1 AND e.status = 'enrolled'
       ORDER BY c.created_at DESC`,
      [req.auth.sub],
    );
  }
  if (req.auth.role === "student") {
    result = {
      ...result,
      rows: result.rows.map(({ join_code: _joinCode, ...course }) => course),
    };
  }
  res.json({ courses: result.rows });
}));

app.post("/api/courses", requireRoles("teacher", "admin"), asyncRoute(async (req, res) => {
  const title = requiredString(req.body?.title, "title", 300);
  const joinCode = randomBytes(5).toString("hex").toUpperCase();
  const termId = optionalString(req.body?.termId, "termId", 200);
  const schedule = req.body?.schedule ?? null;
  if (schedule !== null && (typeof schedule !== "object" || Array.isArray(schedule))) {
    return res.status(400).json({ error: "schedule must be a JSON object or null" });
  }
  if (schedule?.color !== undefined) {
    schedule.color = validateClassColor(schedule.color);
  }
  if (schedule === null && termId === null) {
    return res.status(400).json({ error: "Either schedule or termId is required" });
  }

  let teacherId = req.auth.sub;
  if (req.auth.role === "admin" && req.body?.teacherId) {
    teacherId = uuidParam(req.body.teacherId, "teacherId");
    const teacher = await pool.query("SELECT role FROM users WHERE id = $1", [teacherId]);
    if (teacher.rows[0]?.role !== "teacher") {
      return res.status(400).json({ error: "teacherId must belong to a teacher" });
    }
  }
  const result = await pool.query(
    `INSERT INTO courses (title, join_code, teacher_id, schedule, term_id)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [title, joinCode, teacherId, schedule, termId],
  );
  res.status(201).json({ course: result.rows[0] });
}));

app.post("/api/courses/join", requireRoles("student"), asyncRoute(async (req, res) => {
  const joinCode = requiredString(req.body?.joinCode, "joinCode", 100).toUpperCase();
  const course = await pool.query(
    "SELECT id FROM courses WHERE upper(join_code) = $1",
    [joinCode],
  );
  if (!course.rows[0]) return res.status(404).json({ error: "Invalid class code" });

  const result = await pool.query(
    `INSERT INTO enrollments (student_id, course_id)
     VALUES ($1, $2)
     ON CONFLICT (student_id, course_id)
     DO UPDATE SET status = 'enrolled'
     RETURNING *`,
    [req.auth.sub, course.rows[0].id],
  );
  res.status(201).json({ enrollment: result.rows[0] });
}));

app.get("/api/courses/:courseId", asyncRoute(async (req, res) => {
  const courseId = uuidParam(req.params.courseId, "courseId");
  const course = await getCourse(courseId);
  if (!course) return res.status(404).json({ error: "Course not found" });
  if (!(await canReadCourse(courseId, req.auth))) {
    return res.status(403).json({ error: "Course access required" });
  }
  if (req.auth.role === "student") {
    const { join_code: _joinCode, ...visibleCourse } = course;
    return res.json({ course: visibleCourse });
  }
  res.json({ course });
}));

app.patch("/api/courses/:courseId", asyncRoute(async (req, res) => {
  const courseId = uuidParam(req.params.courseId, "courseId");
  const access = await requireCourseStaff(courseId, req.auth);
  if (access.error) return res.status(access.error.status).json({ error: access.error.message });

  if (!Object.prototype.hasOwnProperty.call(req.body ?? {}, "studentsCanPost") &&
      !Object.prototype.hasOwnProperty.call(req.body ?? {}, "students_can_post")) {
    return res.status(400).json({ error: "studentsCanPost is required" });
  }
  const rawValue = req.body.studentsCanPost ?? req.body.students_can_post;
  if (typeof rawValue !== "boolean") {
    return res.status(400).json({ error: "studentsCanPost must be a boolean" });
  }
  const result = await pool.query(
    "UPDATE courses SET students_can_post = $1 WHERE id = $2 RETURNING *",
    [rawValue, courseId],
  );
  res.json({ course: result.rows[0] });
}));

app.post("/api/courses/:courseId/enroll", requireRoles("student"), asyncRoute(async (req, res) => {
  const courseId = uuidParam(req.params.courseId, "courseId");
  const course = await getCourse(courseId);
  if (!course) return res.status(404).json({ error: "Course not found" });
  const joinCode = requiredString(req.body?.joinCode, "joinCode", 100).toUpperCase();
  if (joinCode !== course.join_code) {
    return res.status(403).json({ error: "A valid joinCode is required for this course" });
  }
  const result = await pool.query(
    `INSERT INTO enrollments (student_id, course_id)
     VALUES ($1, $2)
     ON CONFLICT (student_id, course_id)
     DO UPDATE SET status = 'enrolled'
     RETURNING *`,
    [req.auth.sub, courseId],
  );
  res.status(201).json({ enrollment: result.rows[0] });
}));

app.get("/api/courses/:courseId/enrollments", asyncRoute(async (req, res) => {
  const courseId = uuidParam(req.params.courseId, "courseId");
  const access = await requireCourseStaff(courseId, req.auth);
  if (access.error) return res.status(access.error.status).json({ error: access.error.message });
  const result = await pool.query(
    `SELECT e.id, e.student_id, u.name AS student_name, u.email AS student_email,
            e.course_id, e.enrolled_at, e.status
     FROM enrollments e JOIN users u ON u.id = e.student_id
     WHERE e.course_id = $1 ORDER BY e.enrolled_at`,
    [courseId],
  );
  res.json({ enrollments: result.rows });
}));

app.post("/api/courses/:courseId/enrollments", asyncRoute(async (req, res) => {
  const courseId = uuidParam(req.params.courseId, "courseId");
  const access = await requireCourseStaff(courseId, req.auth);
  if (access.error) return res.status(access.error.status).json({ error: access.error.message });
  const studentId = uuidParam(req.body?.studentId, "studentId");
  const student = await pool.query("SELECT role FROM users WHERE id = $1", [studentId]);
  if (student.rows[0]?.role !== "student") {
    return res.status(400).json({ error: "studentId must belong to a student" });
  }
  const result = await pool.query(
    `INSERT INTO enrollments (student_id, course_id)
     VALUES ($1, $2)
     ON CONFLICT (student_id, course_id) DO UPDATE SET status = 'enrolled'
     RETURNING *`,
    [studentId, courseId],
  );
  res.status(201).json({ enrollment: result.rows[0] });
}));

app.get("/api/courses/:courseId/people", asyncRoute(async (req, res) => {
  const courseId = uuidParam(req.params.courseId, "courseId");
  if (!(await getCourse(courseId))) return res.status(404).json({ error: "Course not found" });
  if (!(await canReadCourse(courseId, req.auth))) {
    return res.status(403).json({ error: "Course access required" });
  }
  const result = await pool.query(
    `SELECT id, name, email, 'teacher' AS role
     FROM users
     WHERE id = (SELECT teacher_id FROM courses WHERE id = $1)
     UNION ALL
     SELECT u.id, u.name, u.email, 'student' AS role
     FROM users u
     JOIN enrollments e ON e.student_id = u.id
     WHERE e.course_id = $1 AND e.status = 'enrolled'
     ORDER BY role, name`,
    [courseId],
  );
  res.json({ people: result.rows });
}));

app.get("/api/courses/:courseId/announcements", asyncRoute(async (req, res) => {
  const courseId = uuidParam(req.params.courseId, "courseId");
  if (!(await getCourse(courseId))) return res.status(404).json({ error: "Course not found" });
  if (!(await canReadCourse(courseId, req.auth))) {
    return res.status(403).json({ error: "Course access required" });
  }
  const result = await pool.query(
    `SELECT id, author_id, body, created_at
     FROM announcements
     WHERE course_id = $1
     ORDER BY created_at DESC, id DESC`,
    [courseId],
  );
  res.json({ announcements: result.rows });
}));

app.post("/api/courses/:courseId/announcements", asyncRoute(async (req, res) => {
  const courseId = uuidParam(req.params.courseId, "courseId");
  const course = await getCourse(courseId);
  if (!course) return res.status(404).json({ error: "Course not found" });
  if (!(await canReadCourse(courseId, req.auth))) {
    return res.status(403).json({ error: "Course access required" });
  }
  if (req.auth.role === "student" && course.students_can_post === false) {
    return res.status(403).json({ error: "Student posting is disabled for this class" });
  }
  const body = requiredString(req.body?.body, "body", 10000);
  const result = await pool.query(
    `INSERT INTO announcements (course_id, author_id, body)
     VALUES ($1, $2, $3)
     RETURNING id, author_id, body, created_at`,
    [courseId, req.auth.sub, body],
  );
  res.status(201).json({ announcement: result.rows[0] });
}));

app.patch("/api/enrollments/:enrollmentId", asyncRoute(async (req, res) => {
  const enrollmentId = uuidParam(req.params.enrollmentId, "enrollmentId");
  const status = enumValue(req.body?.status, ["enrolled", "completed", "dropped"], "status");
  const enrollment = await pool.query("SELECT * FROM enrollments WHERE id = $1", [enrollmentId]);
  if (!enrollment.rows[0]) return res.status(404).json({ error: "Enrollment not found" });
  const access = await requireCourseStaff(enrollment.rows[0].course_id, req.auth);
  if (access.error) return res.status(access.error.status).json({ error: access.error.message });
  const result = await pool.query(
    "UPDATE enrollments SET status = $1 WHERE id = $2 RETURNING *",
    [status, enrollmentId],
  );
  res.json({ enrollment: result.rows[0] });
}));

app.get("/api/courses/:courseId/lessons", asyncRoute(async (req, res) => {
  const courseId = uuidParam(req.params.courseId, "courseId");
  if (!(await getCourse(courseId))) return res.status(404).json({ error: "Course not found" });
  if (!(await canReadCourse(courseId, req.auth))) {
    return res.status(403).json({ error: "Course access required" });
  }
  const result = await pool.query(
    "SELECT * FROM lessons WHERE course_id = $1 ORDER BY created_at",
    [courseId],
  );
  res.json({ lessons: result.rows });
}));

app.post("/api/courses/:courseId/lessons", asyncRoute(async (req, res) => {
  const courseId = uuidParam(req.params.courseId, "courseId");
  const access = await requireCourseStaff(courseId, req.auth);
  if (access.error) return res.status(access.error.status).json({ error: access.error.message });
  const title = requiredString(req.body?.title, "title", 300);
  const type = enumValue(req.body?.type, ["material", "assignment", "quiz"], "type");
  const topic = optionalString(req.body?.topic, "topic", 200);
  const dueDate = req.body?.dueDate ?? null;
  if (dueDate !== null && (typeof dueDate !== "string" || Number.isNaN(Date.parse(dueDate)))) {
    return res.status(400).json({ error: "dueDate must be a valid date" });
  }
  const contentOrUrl = optionalString(req.body?.contentOrUrl, "contentOrUrl");
  const docUrl = googleDocUrl(req.body?.googleDocUrl);
  const result = await pool.query(
    `INSERT INTO lessons (course_id, title, type, topic, due_date, content_or_url, google_doc_url)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
    [courseId, title, type, topic, dueDate, contentOrUrl, docUrl],
  );
  res.status(201).json({ lesson: result.rows[0] });
}));

app.post("/api/lessons/:lessonId/submissions", requireRoles("student"), asyncRoute(async (req, res) => {
  const lessonId = uuidParam(req.params.lessonId, "lessonId");
  const lessonResult = await pool.query("SELECT * FROM lessons WHERE id = $1", [lessonId]);
  const lesson = lessonResult.rows[0];
  if (!lesson) return res.status(404).json({ error: "Lesson not found" });
  if (lesson.type === "material") {
    return res.status(400).json({ error: "Materials do not accept submissions" });
  }
  if (!(await canReadCourse(lesson.course_id, req.auth))) {
    return res.status(403).json({ error: "Active course enrollment required" });
  }
  const content = requiredString(req.body?.content, "content");
  const result = await pool.query(
    `INSERT INTO submissions (student_id, lesson_id, content)
     VALUES ($1, $2, $3)
     ON CONFLICT (student_id, lesson_id)
     DO UPDATE SET content = EXCLUDED.content, submitted_at = now()
     RETURNING id, student_id, lesson_id, content, submitted_at, score, feedback, graded_by, graded_at`,
    [req.auth.sub, lessonId, content],
  );
  res.status(201).json({ submission: result.rows[0] });
}));

app.get("/api/lessons/:lessonId/submissions", asyncRoute(async (req, res) => {
  const lessonId = uuidParam(req.params.lessonId, "lessonId");
  const lessonResult = await pool.query("SELECT * FROM lessons WHERE id = $1", [lessonId]);
  const lesson = lessonResult.rows[0];
  if (!lesson) return res.status(404).json({ error: "Lesson not found" });
  const access = await requireCourseStaff(lesson.course_id, req.auth);
  if (access.error) {
    if (access.error.status === 404) return res.status(404).json({ error: "Lesson not found" });
    if (req.auth.role !== "student" || !(await canReadCourse(lesson.course_id, req.auth))) {
      return res.status(access.error.status).json({ error: access.error.message });
    }
    const ownSubmission = await pool.query(
      `SELECT id, student_id, lesson_id, content, submitted_at, score, feedback, graded_at
       FROM submissions WHERE lesson_id = $1 AND student_id = $2`,
      [lessonId, req.auth.sub],
    );
    return res.json({ submissions: ownSubmission.rows });
  }
  const result = await pool.query(
    `SELECT s.id, s.student_id, u.name AS student_name, s.lesson_id, s.content,
            s.submitted_at, s.score, s.feedback, s.graded_by, s.graded_at
     FROM submissions s JOIN users u ON u.id = s.student_id
     WHERE s.lesson_id = $1 ORDER BY s.submitted_at`,
    [lessonId],
  );
  res.json({ submissions: result.rows });
}));

app.patch("/api/submissions/:submissionId/grade", asyncRoute(async (req, res) => {
  const submissionId = uuidParam(req.params.submissionId, "submissionId");
  const score = req.body?.score;
  if (typeof score !== "number" || !Number.isFinite(score) || score < 0 || score > 100) {
    return res.status(400).json({ error: "score must be a number from 0 to 100" });
  }
  const feedback = optionalString(req.body?.feedback, "feedback");
  const submissionResult = await pool.query(
    `SELECT s.id, l.course_id FROM submissions s
     JOIN lessons l ON l.id = s.lesson_id WHERE s.id = $1`,
    [submissionId],
  );
  const submission = submissionResult.rows[0];
  if (!submission) return res.status(404).json({ error: "Submission not found" });
  const access = await requireCourseStaff(submission.course_id, req.auth);
  if (access.error) return res.status(access.error.status).json({ error: access.error.message });
  const result = await pool.query(
    `UPDATE submissions
     SET score = $1, feedback = $2, graded_by = $3, graded_at = now()
     WHERE id = $4
     RETURNING id, student_id, lesson_id, content, submitted_at, score, feedback, graded_by, graded_at`,
    [score, feedback, req.auth.sub, submissionId],
  );
  res.json({ submission: result.rows[0] });
}));

app.get("/api/courses/:courseId/attendance", asyncRoute(async (req, res) => {
  const courseId = uuidParam(req.params.courseId, "courseId");
  if (!(await getCourse(courseId))) return res.status(404).json({ error: "Course not found" });
  const access = await requireCourseStaff(courseId, req.auth);
  if (access.error) {
    if (req.auth.role !== "student" || !(await canReadCourse(courseId, req.auth))) {
      return res.status(access.error.status).json({ error: access.error.message });
    }
    const ownAttendance = await pool.query(
      `SELECT id, student_id, course_id, recorded_at, status
       FROM attendance WHERE course_id = $1 AND student_id = $2 ORDER BY recorded_at DESC`,
      [courseId, req.auth.sub],
    );
    return res.json({ attendance: ownAttendance.rows });
  }
  const result = await pool.query(
    `SELECT a.id, a.student_id, u.name AS student_name, a.course_id,
            a.recorded_at, a.status, a.recorded_by
     FROM attendance a JOIN users u ON u.id = a.student_id
     WHERE a.course_id = $1 ORDER BY a.recorded_at DESC`,
    [courseId],
  );
  res.json({ attendance: result.rows });
}));

app.post("/api/courses/:courseId/attendance", asyncRoute(async (req, res) => {
  const courseId = uuidParam(req.params.courseId, "courseId");
  const access = await requireCourseStaff(courseId, req.auth);
  if (access.error) return res.status(access.error.status).json({ error: access.error.message });
  const studentId = uuidParam(req.body?.studentId, "studentId");
  const status = enumValue(req.body?.status, ["present", "absent", "late", "excused"], "status");
  const recordedAt = req.body?.recordedAt ?? new Date().toISOString();
  if (typeof recordedAt !== "string" || Number.isNaN(Date.parse(recordedAt))) {
    return res.status(400).json({ error: "recordedAt must be a valid date" });
  }
  const enrolled = await pool.query(
    `SELECT 1 FROM enrollments
     WHERE student_id = $1 AND course_id = $2 AND status = 'enrolled'`,
    [studentId, courseId],
  );
  if (!enrolled.rowCount) return res.status(400).json({ error: "Student is not actively enrolled in this course" });
  const result = await pool.query(
    `INSERT INTO attendance (student_id, course_id, recorded_at, status, recorded_by)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [studentId, courseId, recordedAt, status, req.auth.sub],
  );
  res.status(201).json({ attendance: result.rows[0] });
}));

app.use((error, _req, res, _next) => {
  if (error.code === "23505") {
    return res.status(409).json({ error: "A record with these details already exists" });
  }
  if (error.code === "23503") {
    return res.status(400).json({ error: "A referenced record does not exist" });
  }
  if (error.code === "22P02" || error.code === "22007" || error.code === "22P03") {
    return res.status(400).json({ error: "Invalid value for a database field" });
  }
  console.error("Request failed:", error);
  return res.status(error.status ?? 500).json({
    error: error.status ? error.message : "Internal server error",
  });
});

const server = app.listen(port, () => {
  console.log(`Classroom API listening on port ${port}`);
});

async function shutdown() {
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
