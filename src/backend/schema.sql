CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('student', 'teacher', 'admin');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE enrollment_status AS ENUM ('enrolled', 'completed', 'dropped');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE lesson_type AS ENUM ('material', 'assignment', 'quiz');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE attendance_status AS ENUM ('present', 'absent', 'late', 'excused');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role user_role NOT NULL DEFAULT 'student',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique ON users (lower(email));

CREATE TABLE IF NOT EXISTS courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (length(trim(title)) > 0),
  join_code TEXT NOT NULL UNIQUE,
  teacher_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  schedule JSONB,
  term_id TEXT,
  students_can_post BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (schedule IS NOT NULL OR term_id IS NOT NULL)
);

DO $$
DECLARE
  course_row RECORD;
  generated_code TEXT;
BEGIN
  FOR course_row IN SELECT id FROM courses WHERE join_code IS NULL LOOP
    LOOP
      generated_code := upper(encode(gen_random_bytes(5), 'hex'));
      EXIT WHEN NOT EXISTS (
        SELECT 1 FROM courses WHERE upper(join_code) = generated_code
      );
    END LOOP;
    UPDATE courses SET join_code = generated_code WHERE id = course_row.id;
  END LOOP;
END $$;

ALTER TABLE courses ALTER COLUMN join_code SET NOT NULL;
ALTER TABLE courses ADD COLUMN IF NOT EXISTS students_can_post BOOLEAN NOT NULL DEFAULT true;

CREATE TABLE IF NOT EXISTS enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  enrolled_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  status enrollment_status NOT NULL DEFAULT 'enrolled',
  UNIQUE (student_id, course_id)
);

CREATE TABLE IF NOT EXISTS lessons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (length(trim(title)) > 0),
  type lesson_type NOT NULL,
  topic TEXT,
  due_date TIMESTAMPTZ,
  content_or_url TEXT,
  google_doc_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL CHECK (length(trim(body)) > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE lessons ADD COLUMN IF NOT EXISTS topic TEXT;
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS google_doc_url TEXT;

CREATE TABLE IF NOT EXISTS submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  content TEXT NOT NULL DEFAULT '',
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  score NUMERIC(6, 2) CHECK (score IS NULL OR (score >= 0 AND score <= 100)),
  feedback TEXT,
  graded_by UUID REFERENCES users(id) ON DELETE SET NULL,
  graded_at TIMESTAMPTZ,
  UNIQUE (student_id, lesson_id)
);

CREATE TABLE IF NOT EXISTS attendance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  status attendance_status NOT NULL,
  recorded_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS enrollments_course_idx ON enrollments (course_id);
CREATE INDEX IF NOT EXISTS lessons_course_idx ON lessons (course_id);
CREATE INDEX IF NOT EXISTS announcements_course_time_idx ON announcements (course_id, created_at DESC);
CREATE INDEX IF NOT EXISTS submissions_lesson_idx ON submissions (lesson_id);
CREATE INDEX IF NOT EXISTS attendance_course_time_idx ON attendance (course_id, recorded_at);
