const baseUrl = (process.env.CLASSROOM_API_URL ?? "http://localhost:3000").replace(/\/+$/, "");
const email = process.env.STUDENT_EMAIL;
const password = process.env.STUDENT_PASSWORD;

if (!email || !password) {
  console.error("Set STUDENT_EMAIL and STUDENT_PASSWORD before running this example.");
  process.exit(1);
}

async function request(path, token, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(`${options.method ?? "GET"} ${path} failed (${response.status}): ${body?.error ?? response.statusText}`);
  }
  return body;
}

async function main() {
  const login = await request("/api/auth/login", null, {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  const token = login.token;
  const { user } = await request("/api/me", token);

  if (user.role !== "student") {
    throw new Error(`Expected a student account, got role "${user.role}".`);
  }

  const { courses } = await request("/api/courses", token);
  const courseReports = await Promise.all(courses.map(async (course) => {
    const [{ lessons }, { attendance }] = await Promise.all([
      request(`/api/courses/${encodeURIComponent(course.id)}/lessons`, token),
      request(`/api/courses/${encodeURIComponent(course.id)}/attendance`, token),
    ]);

    const gradedLessons = lessons.filter((lesson) => lesson.type !== "material");
    const submissions = await Promise.all(gradedLessons.map(async (lesson) => {
      const { submissions: lessonSubmissions } = await request(
        `/api/lessons/${encodeURIComponent(lesson.id)}/submissions`,
        token,
      );
      return lessonSubmissions.map((submission) => ({
        lessonId: lesson.id,
        lessonTitle: lesson.title,
        type: lesson.type,
        dueDate: lesson.due_date,
        ...submission,
        score: submission.score === null ? null : Number(submission.score),
      }));
    }));

    return {
      courseId: course.id,
      courseTitle: course.title,
      grades: submissions.flat(),
      attendance,
    };
  }));

  const grades = courseReports.flatMap((course) =>
    course.grades
      .filter((submission) => submission.score !== null)
      .map((submission) => ({ courseTitle: course.courseTitle, ...submission })),
  );
  const allSubmissions = courseReports.flatMap((course) => course.grades);
  const attendanceRecords = courseReports.flatMap((course) =>
    course.attendance.map((record) => ({ courseTitle: course.courseTitle, ...record })),
  );
  const averageGrade = grades.length
    ? Math.round((grades.reduce((sum, grade) => sum + grade.score, 0) / grades.length) * 100) / 100
    : null;
  const attendanceByStatus = attendanceRecords.reduce((counts, record) => {
    counts[record.status] = (counts[record.status] ?? 0) + 1;
    return counts;
  }, {});

  console.log(JSON.stringify({
    student: { id: user.id, name: user.name, email: user.email },
    stats: {
      courseCount: courses.length,
      assignmentOrQuizCount: courseReports.reduce((sum, course) => sum + course.grades.length, 0),
      submissionCount: allSubmissions.length,
      gradedSubmissionCount: grades.length,
      averageGrade,
      attendanceRecordCount: attendanceRecords.length,
      attendanceByStatus,
    },
    courses: courseReports.map(({ courseId, courseTitle, grades: courseGrades, attendance }) => ({
      courseId,
      courseTitle,
      grades: courseGrades,
      attendanceCount: attendance.length,
      attendanceByStatus: attendance.reduce((counts, record) => {
        counts[record.status] = (counts[record.status] ?? 0) + 1;
        return counts;
      }, {}),
    })),
  }, null, 2));
}

main().catch((error) => {
  console.error("Could not retrieve student grades and stats:", error.message);
  process.exitCode = 1;
});
