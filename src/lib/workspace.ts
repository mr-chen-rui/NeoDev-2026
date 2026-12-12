export type GradeWeight = {
	category: string;
	weight: number;
};

export type Assignment = {
	id: string;
	title: string;
	dueDate: string;
	category: string;
	weight: number;
	score: number | null;
};

export type PinnedLink = {
	id: string;
	title: string;
	url: string;
};

export type Course = {
	id: string;
	name: string;
	color: string;
	weights: GradeWeight[];
	assignments: Assignment[];
	target: number;
	notes: string;
	links: PinnedLink[];
};

export const seedCourses: Course[] = [
	{
		id: 'biology',
		name: 'Biology 204',
		color: 'var(--color-palette-de765a)',
		target: 85,
		weights: [
			{ category: 'Assignments', weight: 30 },
			{ category: 'Midterm', weight: 30 },
			{ category: 'Final', weight: 40 }
		],
		assignments: [
			{ id: 'bio-lab-1', title: 'Cell structure lab', dueDate: '2026-12-08', category: 'Assignments', weight: 45, score: 92 },
			{ id: 'bio-reading', title: 'Membrane transport notes', dueDate: '2026-12-16', category: 'Assignments', weight: 55, score: null },
			{ id: 'bio-midterm', title: 'Midterm exam', dueDate: '2026-12-02', category: 'Midterm', weight: 100, score: 81 },
			{ id: 'bio-final', title: 'Final exam', dueDate: '2026-12-19', category: 'Final', weight: 100, score: null }
		],
		notes: 'Review the diagrams from lecture 8 before the final.\n\nAsk Dr. Chen about the lab extension.',
		links: [
			{ id: 'bio-link-1', title: 'Course syllabus', url: 'https://example.com/biology-syllabus' },
			{ id: 'bio-link-2', title: 'Lab schedule', url: 'https://example.com/lab-schedule' }
		]
	},
	{
		id: 'statistics',
		name: 'Statistics 210',
		color: 'var(--color-palette-5b9e8a)',
		target: 90,
		weights: [
			{ category: 'Problem sets', weight: 35 },
			{ category: 'Midterm', weight: 25 },
			{ category: 'Final', weight: 40 }
		],
		assignments: [
			{ id: 'stat-ps1', title: 'Problem set 5', dueDate: '2026-12-05', category: 'Problem sets', weight: 50, score: 94 },
			{ id: 'stat-ps2', title: 'Problem set 6', dueDate: '2026-12-17', category: 'Problem sets', weight: 50, score: null },
			{ id: 'stat-midterm', title: 'Midterm exam', dueDate: '2026-11-28', category: 'Midterm', weight: 100, score: 88 },
			{ id: 'stat-final', title: 'Cumulative final', dueDate: '2026-12-21', category: 'Final', weight: 100, score: null }
		],
		notes: 'Formula sheet is allowed on the final.\nFocus on confidence intervals and sampling distributions.',
		links: [{ id: 'stat-link-1', title: 'Lecture notes', url: 'https://example.com/statistics-notes' }]
	},
	{
		id: 'literature',
		name: 'World Literature',
		color: 'var(--color-palette-d3a13f)',
		target: 88,
		weights: [
			{ category: 'Essays', weight: 50 },
			{ category: 'Participation', weight: 20 },
			{ category: 'Final project', weight: 30 }
		],
		assignments: [
			{ id: 'lit-essay-1', title: 'Comparative essay', dueDate: '2026-12-04', category: 'Essays', weight: 50, score: 87 },
			{ id: 'lit-essay-2', title: 'Close reading', dueDate: '2026-12-18', category: 'Essays', weight: 50, score: null },
			{ id: 'lit-participation', title: 'Seminar participation', dueDate: '2026-12-19', category: 'Participation', weight: 100, score: 96 },
			{ id: 'lit-project', title: 'Final project', dueDate: '2026-12-22', category: 'Final project', weight: 100, score: null }
		],
		notes: 'Bring the annotated copy of The Odyssey to seminar.',
		links: [{ id: 'lit-link-1', title: 'Reading list', url: 'https://example.com/reading-list' }]
	}
];

export function effectiveWeight(course: Course, assignment: Assignment) {
	const totalSyllabusWeight = course.weights.reduce((sum, item) => sum + item.weight, 0);
	const categoryWeight = course.weights.find((item) => item.category === assignment.category)?.weight ?? 0;
	const categoryItems = course.assignments.filter((item) => item.category === assignment.category);
	const totalItemWeight = categoryItems.reduce((sum, item) => sum + item.weight, 0);
	return totalItemWeight && totalSyllabusWeight
		? ((categoryWeight / totalSyllabusWeight) * 100 * assignment.weight) / totalItemWeight
		: 0;
}

export function gradeSummary(course: Course) {
	let earned = 0;
	let gradedWeight = 0;
	for (const assignment of course.assignments) {
		if (assignment.score === null) continue;
		const weight = effectiveWeight(course, assignment);
		earned += (assignment.score * weight) / 100;
		gradedWeight += weight;
	}
	const remainingWeight = Math.max(0, 100 - gradedWeight);
	return {
		average: gradedWeight ? (earned / gradedWeight) * 100 : null,
		earned,
		gradedWeight,
		remainingWeight,
		needed: remainingWeight ? ((course.target - earned) / remainingWeight) * 100 : null
	};
}

export function categoryAverage(course: Course, category: string) {
	const graded = course.assignments.filter((assignment) => assignment.category === category && assignment.score !== null);
	const totalWeight = graded.reduce((sum, assignment) => sum + assignment.weight, 0);
	return totalWeight
		? graded.reduce((sum, assignment) => sum + (assignment.score ?? 0) * assignment.weight, 0) / totalWeight
		: null;
}