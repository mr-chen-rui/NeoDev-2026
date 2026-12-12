export type ClassroomPerson = {
	id: string;
	name: string;
	email: string;
	role: 'teacher' | 'student';
	color: string;
};

export type ClassroomPost = {
	id: string;
	authorId: string;
	body: string;
	createdAt: string;
};

export type ClassworkItem = {
	id: string;
	title: string;
	description: string;
	dueDate: string | null;
	topic: string;
	googleDocUrl?: string | null;
	type?: 'material' | 'assignment' | 'quiz';
	score?: number | null;
	submitted?: boolean;
};

export type Classroom = {
	id: string;
	name: string;
	subject: string;
	section: string;
	room: string;
	color: string;
	teacherId: string;
	joinCode?: string | null;
	studentsCanPost?: boolean;
	people: ClassroomPerson[];
	posts: ClassroomPost[];	
	classwork: ClassworkItem[];
};

const teacher: ClassroomPerson = {
	id: 'teacher-chen',
	name: 'Dr. Maya Chen',
	email: 'maya.chen@example.edu',
	role: 'teacher',
	color: 'var(--color-brand)'
};

const classmates: ClassroomPerson[] = [
	{ id: 'student-1', name: 'Jordan Lee', email: 'jordan.lee@example.edu', role: 'student', color: 'var(--color-palette-cf7b59)' },
	{ id: 'student-2', name: 'Amara Okafor', email: 'amara.okafor@example.edu', role: 'student', color: 'var(--color-palette-6787a0)' },
	{ id: 'student-3', name: 'Theo Martin', email: 'theo.martin@example.edu', role: 'student', color: 'var(--color-palette-b28a40)' },
	{ id: 'student-4', name: 'Sofia Alvarez', email: 'sofia.alvarez@example.edu', role: 'student', color: 'var(--color-palette-92739c)' },
	{ id: 'student-5', name: 'Ethan Park', email: 'ethan.park@example.edu', role: 'student', color: 'var(--color-palette-638d79)' }
];

export const seedClassrooms: Classroom[] = [
	{
		id: 'biology',
		name: 'Biology 204',
		subject: 'Biology',
		section: 'Section B · Fall 2026',
		room: 'Science 214',
		color: 'var(--color-palette-39796c)',
		teacherId: teacher.id,
		people: [teacher, ...classmates],
		posts: [
			{ id: 'bio-post-1', authorId: teacher.id, body: 'Welcome to our final week. We will use Thursday to review cell signaling and membrane transport. Bring your annotated lab notes so we can work through the diagrams together.', createdAt: '2026-12-11T09:15:00.000Z' },
			{ id: 'bio-post-2', authorId: teacher.id, body: 'Lab room update: our review session will meet in Science 214. The updated lab schedule is in the pinned course resources.', createdAt: '2026-12-09T14:30:00.000Z' }
		],
		classwork: [
			{ id: 'bio-work-1', title: 'Membrane transport notes', description: 'Complete the guided notes and add one question for our review discussion.', dueDate: '2026-12-16', topic: 'Cell biology' },
			{ id: 'bio-work-2', title: 'Final exam review', description: 'Use the study guide to prepare for the cumulative exam.', dueDate: '2026-12-19', topic: 'Assessments' },
			{ id: 'bio-work-3', title: 'Cell structure lab', description: 'Reference sheet and microscope images from the lab session.', dueDate: null, topic: 'Lab resources' }
		]
	},
	{
		id: 'statistics',
		name: 'Statistics 210',
		subject: 'Statistics',
		section: 'Section A · Fall 2026',
		room: 'North Hall 108',
		color: 'var(--color-palette-547e9a)',
		teacherId: teacher.id,
		people: [teacher, ...classmates.slice(0, 4)],
		posts: [
			{ id: 'stats-post-1', authorId: teacher.id, body: 'I posted the final review outline. Prioritize confidence intervals, sampling distributions, and interpreting model output. Add questions to the thread before Monday.', createdAt: '2026-12-10T16:00:00.000Z' }
		],
		classwork: [
			{ id: 'stats-work-1', title: 'Problem set 6', description: 'Practice with confidence intervals and sample size.', dueDate: '2026-12-17', topic: 'Problem sets' },
			{ id: 'stats-work-2', title: 'Cumulative final', description: 'The final review outline and formula sheet are attached in course resources.', dueDate: '2026-12-21', topic: 'Assessments' }
		]
	},
	{
		id: 'literature',
		name: 'World Literature',
		subject: 'Humanities',
		section: 'Seminar · Fall 2026',
		room: 'Arts 302',
		color: 'var(--color-palette-a27837)',
		teacherId: teacher.id,
		people: [teacher, ...classmates.slice(1)],
		posts: [
			{ id: 'lit-post-1', authorId: teacher.id, body: 'For our last seminar, bring one passage from The Odyssey that changed meaning for you on a second reading. We will use these passages to open the discussion.', createdAt: '2026-12-10T11:00:00.000Z' }
		],
		classwork: [
			{ id: 'lit-work-1', title: 'Close reading', description: 'Choose a short passage and explain how its imagery supports the larger theme.', dueDate: '2026-12-18', topic: 'Essays' },
			{ id: 'lit-work-2', title: 'Final project', description: 'Share your project outline and one source you plan to use.', dueDate: '2026-12-22', topic: 'Projects' }
		]
	}
];

export function personById(classroom: Classroom, id: string) {
	return classroom.people.find((person) => person.id === id);
}

export function upcomingClasswork(classrooms: Classroom[], today = new Date().toISOString().slice(0, 10)) {
	return classrooms
		.flatMap((classroom) => classroom.classwork
			.filter((item) => item.dueDate && item.dueDate >= today)
			.map((item) => ({ classroom, item })))
		.sort((a, b) => (a.item.dueDate ?? '').localeCompare(b.item.dueDate ?? ''));
}
