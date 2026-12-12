# NEOLEARN Classroom

NEOLEARN combines a SvelteKit classroom frontend with an Express REST API backed
by PostgreSQL. The frontend uses the API for authentication, courses, classwork,
class rosters, announcements, submissions/grades, and attendance.

## Requirements and setup

- Node.js 20 or newer
- PostgreSQL 13 or newer

1. Create a PostgreSQL database, then copy `.env.example` to `.env` and set
   `DATABASE_URL` and a private `JWT_SECRET` of at least 32 characters.
2. Install frontend and backend dependencies with `npm install`.
3. Apply the schema with `npm run migrate`.
4. Start the API and frontend in separate terminals:

   ```sh
   npm run backend
   npm run dev
   ```

The API listens on port 3000 by default. Set `PORT` to change it.
`CLASSROOM_API_URL` is the backend origin used by the SvelteKit same-origin API
proxy. Set `PGSSL=true` to require TLS for the PostgreSQL connection.

Sign in through the frontend with an existing user account. New public
registrations can still be created using `POST /api/auth/register`; registration
creates student accounts. To bootstrap the first admin, register a user and
promote that account directly in PostgreSQL:

```sql
UPDATE users SET role = 'admin' WHERE lower(email) = lower('admin@example.com');
```

Admins can then create teacher accounts through `POST /api/users`. Passwords must
be at least 12 characters and no more than 72 UTF-8 bytes. Password hashes are
never returned by the API.

Every class automatically gets a unique class code when created. Teachers can
reveal or hide it from the class header and share it in the class People
section. Students can enter it from their Classes home screen to enroll.
Teachers and students can complete these tasks in the app without manually
calling API endpoints.

## Authentication

Register at `POST /api/auth/register` or log in at `POST /api/auth/login`. Both
return a bearer token. Include it on protected requests:

```http
Authorization: Bearer <token>
```

Tokens expire after two hours. All routes under `/api` other than registration
and login require authentication. `/health` checks the database connection.

## Endpoints

| Method | Path | Access |
| --- | --- | --- |
| POST | `/api/auth/register` | Public; creates a student |
| POST | `/api/auth/login` | Public |
| GET | `/api/me` | Authenticated |
| GET, POST | `/api/users` | Admin (POST creates student, teacher, or admin) |
| GET, POST | `/api/courses` | GET returns visible courses; POST teacher/admin |
| GET | `/api/courses/:courseId` | Course teacher, enrolled student, or admin |
| POST | `/api/courses/:courseId/enroll` | Student; join code required when configured |
| POST | `/api/courses/join` | Student; enroll using a class code |
| GET, POST | `/api/courses/:courseId/enrollments` | Course teacher/admin |
| GET | `/api/courses/:courseId/people` | Course members |
| PATCH | `/api/enrollments/:enrollmentId` | Course teacher/admin |
| GET, POST | `/api/courses/:courseId/lessons` | GET course members; POST course teacher/admin |
| GET, POST | `/api/courses/:courseId/announcements` | Course members |
| POST | `/api/lessons/:lessonId/submissions` | Enrolled student; assignment or quiz |
| GET | `/api/lessons/:lessonId/submissions` | Course teacher/admin or submitting student |
| PATCH | `/api/submissions/:submissionId/grade` | Course teacher/admin |
| GET, POST | `/api/courses/:courseId/attendance` | GET course teacher/admin or enrolled student; POST course teacher/admin |

Course creation accepts `title`, optional `joinCode`, and at least one of
`schedule` JSON or `termId`. Admins may also pass a teacher's `teacherId`. Lesson
creation accepts `title`, `type` (`material`, `assignment`, or `quiz`), and
optional `topic`, `dueDate`, `contentOrUrl`, and `googleDocUrl` (a Google Docs
document URL). Submissions may be updated by resubmitting to the same lesson.
Grades are numeric percentages from 0 to 100. Attendance statuses are
`present`, `absent`, `late`, and `excused`.

All SQL values are parameterized. The schema is in `src/backend/schema.sql`; the migration
command is safe to run again and adds announcements, classwork topic, and Google Docs columns to existing databases.

The frontend signs in against the API, stores the short-lived bearer token in
browser local storage, and fetches courses, classwork, announcements, grades, and class rosters
through a same-origin SvelteKit proxy at `/api`. Course members can create
announcements, which are saved in PostgreSQL and shown in the class stream.
Teacher/admin accounts can create
courses and assignments from the UI, including assignments linked to a Google Docs
template. Students can open the template's Google Docs `/copy` flow to create a
separate copy in their own Drive; the source document must be shared with the
students (for example, with link access enabled by the teacher). Students see
their enrolled courses and their own submission/grade status.

## Example student client

`example-client.js` logs in a student, fetches their enrolled courses, grades,
submissions, and attendance, then prints a JSON report with course and attendance
counts plus the average of graded assignments and quizzes. It uses Node.js's
built-in `fetch`; no additional client dependency is needed.

Set credentials in environment variables rather than passing the password as a
command-line argument:

```sh
STUDENT_EMAIL=student@example.com STUDENT_PASSWORD='your-password' npm run example:client
```

Set `CLASSROOM_API_URL` if the server is not at `http://localhost:3000`.

## Local demo accounts

After configuring `.env` and running the migration, create two demo teachers and
three demo students (including Bob and Joe) with the same password:

```sh
CONFIRM_DEMO_SEED=true DEMO_PASSWORD=password npm run seed:demo
```

The script refuses to run with `NODE_ENV=production`. Demo accounts use
`@example.test` email addresses:

- Teachers: `bob.teacher@example.test` (Bob), `alice.teacher@example.test` (Alice)
- Students: `joe.student@example.test` (Joe), `jane.student@example.test` (Jane), `sam.student@example.test` (Sam)

The seed command creates or updates these accounts, including resetting their
passwords to `DEMO_PASSWORD` each time. The requested password `password` is
intentionally weak; use these accounts only in a local development database.
