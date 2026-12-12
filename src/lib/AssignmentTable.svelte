<script lang="ts">
	import type { Assignment, Course } from "./workspace";
	import { effectiveWeight } from "./workspace";

	type Row = { course: Course; assignment: Assignment };
	type Props = {
		rows: Row[];
		showCourse: boolean;
		categories: string[];
		activeCourseId: string;
		onScoreChange: (
			courseId: string,
			assignmentId: string,
			score: number | null,
		) => void;
		onAddAssignment: (
			courseId: string,
			assignment: Omit<Assignment, "id" | "score">,
		) => void;
	};

	let {
		rows,
		showCourse,
		categories,
		activeCourseId,
		onScoreChange,
		onAddAssignment,
	}: Props = $props();
	let adding = $state(false);
	let title = $state("");
	let dueDate = $state("2026-12-20");
	let category = $state("");
	let selectedCategory = $derived(
		categories.includes(category)
			? category
			: (categories[0] ?? "Assignments"),
	);
	let itemWeight = $state(100);

	function formatDate(date: string) {
		return new Intl.DateTimeFormat("en", {
			month: "short",
			day: "numeric",
		}).format(new Date(`${date}T12:00:00`));
	}

	function submitAssignment(event: SubmitEvent) {
		event.preventDefault();
		if (!title.trim()) return;
		onAddAssignment(activeCourseId, {
			title: title.trim(),
			dueDate,
			category: selectedCategory,
			weight: Math.max(0, Number(itemWeight) || 0),
		});
		title = "";
		adding = false;
	}
</script>

<section
	class="overflow-hidden rounded-[14px] border border-[var(--color-palette-e4e9e5)] bg-white"
	aria-labelledby="assignment-heading"
>
	<div
		class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-line-soft)] px-5 py-4 sm:px-6"
	>
		<div>
			<h2
				id="assignment-heading"
				class="display-font text-[16px] font-bold text-[var(--color-palette-27342f)]"
			>
				{showCourse ? "Coming up" : "Assignments & grades"}
			</h2>
			<p class="mt-0.5 text-[11px] text-[var(--color-palette-8a9790)]">
				{rows.length}
				{rows.length === 1 ? "item" : "items"} · scores update your average
				instantly
			</p>
		</div>
		{#if showCourse}
			<span
				class="rounded-full bg-[var(--color-palette-eff5f1)] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--color-palette-52806e)]"
			>
				All courses
			</span>
		{:else}
			<button
				class="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-palette-dce5df)] px-3 py-2 text-[11px] font-bold text-[var(--color-palette-477361)] transition hover:border-[var(--color-palette-9db9aa)] hover:bg-[var(--color-palette-f5f8f5)]"
				onclick={() => (adding = !adding)}
			>
				<span class="text-base leading-none" aria-hidden="true">+</span>
				Add assessment
			</button>
		{/if}
	</div>

	{#if adding && showCourse}
		<form
			class="grid gap-3 border-b border-[var(--color-line-soft)] bg-[var(--color-palette-f8faf8)] px-5 py-4 sm:grid-cols-[1.4fr_1fr_1fr_0.7fr_auto] sm:items-end sm:px-6"
			onsubmit={submitAssignment}
		>
			<label
				class="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--color-palette-7d8983)]"
			>
				Title<input
					bind:value={title}
					required
					placeholder="Assessment name"
					class="mt-1.5 block w-full rounded-md border border-[var(--color-palette-dfe5e0)] bg-white px-2.5 py-2 text-xs font-medium normal-case tracking-normal text-[var(--color-palette-34433c)] outline-none focus:border-[var(--color-palette-57927e)]"
				/>
			</label>
			<label
				class="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--color-palette-7d8983)]"
			>
				Due date<input
					bind:value={dueDate}
					type="date"
					placeholder="Select due date"
					required
					class="mt-1.5 block w-full rounded-md border border-[var(--color-palette-dfe5e0)] bg-white px-2.5 py-2 text-xs font-medium normal-case tracking-normal text-[var(--color-palette-34433c)] outline-none focus:border-[var(--color-palette-57927e)]"
				/>
			</label>
			<label
				class="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--color-palette-7d8983)]"
			>
				Category<select
					value={selectedCategory}
					onchange={(event) => (category = event.currentTarget.value)}
					class="mt-1.5 block w-full rounded-md border border-[var(--color-palette-dfe5e0)] bg-white px-2.5 py-2 text-xs font-medium normal-case tracking-normal text-[var(--color-palette-34433c)] outline-none focus:border-[var(--color-palette-57927e)]"
				>
					{#each categories as option}<option value={option}>
							{option}
						</option>{/each}
				</select>
			</label>
			<label
				class="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--color-palette-7d8983)]"
			>
				Category share %<input
					bind:value={itemWeight}
					type="number"
					placeholder="0"
					min="0"
					max="1000"
					class="mt-1.5 block w-full rounded-md border border-[var(--color-palette-dfe5e0)] bg-white px-2.5 py-2 text-xs font-medium normal-case tracking-normal text-[var(--color-palette-34433c)] outline-none focus:border-[var(--color-palette-57927e)]"
				/>
			</label>
			<button
				type="submit"
				class="rounded-md bg-[var(--color-brand)] px-3 py-2 text-[11px] font-bold text-white hover:bg-[var(--color-brand-hover)]"
			>
				Save
			</button>
		</form>
	{/if}

	<div class="thin-scrollbar overflow-x-auto">
		<table class="w-full min-w-152.5 border-collapse text-left">
			<thead
				class="bg-[var(--color-palette-fafbf9)] text-[9px] font-bold uppercase tracking-[0.12em] text-[var(--color-palette-9aa59f)]"
			>
				<tr>
					{#if showCourse}<th class="px-5 py-3 sm:px-6">
							Course
						</th>{/if}
					<th class="px-5 py-3 sm:px-6">Assignment</th>
					<th class="px-4 py-3">Due</th>
					<th class="px-4 py-3 text-right">Weight</th>
					<th class="px-5 py-3 text-right sm:px-6">Score</th>
				</tr>
			</thead>
			<tbody class="divide-y divide-[var(--color-palette-f0f2ef)]">
				{#each rows as row (row.assignment.id)}
					<tr class="transition-colors hover:bg-[var(--color-palette-fcfdfb)]">
						{#if showCourse}<td
								class="max-w-37.5 px-5 py-3.5 sm:px-6"
							>
								<span
									class="inline-flex items-center gap-2 truncate text-[11px] font-semibold text-[var(--color-palette-64716a)]"
								>
									<span
										class="h-2 w-2 shrink-0 rounded-full"
										style={`background:${row.course.color}`}
									></span>{row.course.name}
								</span>
							</td>{/if}
						<td class="px-5 py-3.5 sm:px-6">
							<div
								class="text-[12px] font-semibold text-[var(--color-ink)]"
							>
								{row.assignment.title}
							</div>
							<div class="mt-1 text-[10px] text-[var(--color-palette-9aa59f)]">
								{row.assignment.category}
							</div>
						</td>
						<td
							class="whitespace-nowrap px-4 py-3.5 text-[11px] font-medium text-[var(--color-palette-78857e)]"
						>
							{formatDate(row.assignment.dueDate)}
						</td>
						<td
							class="px-4 py-3.5 text-right text-[11px] font-semibold text-[var(--color-palette-78857e)]"
						>
							{effectiveWeight(
								row.course,
								row.assignment,
							).toFixed(1)}%
						</td>
						<td class="px-5 py-3.5 text-right sm:px-6">
							<div
								class="inline-flex items-center gap-1 rounded-[7px] border border-[var(--color-palette-e4e9e5)] bg-white px-2 py-1 focus-within:border-[var(--color-palette-57927e)]"
							>
								<input
									aria-label={`Score for ${row.assignment.title}`}
									type="number"
									min="0"
									max="100"
									step="0.1"
									value={row.assignment.score ?? ""}
									placeholder="—"
									oninput={(event) => {
										const raw = event.currentTarget.value;
										onScoreChange(
											row.course.id,
											row.assignment.id,
											raw === ""
												? null
												: Math.min(
														100,
														Math.max(
															0,
															Number(raw),
														),
													),
										);
									}}
									class="w-10 bg-transparent text-right text-[12px] font-bold text-[var(--color-palette-345b4d)] outline-none placeholder:text-[var(--color-palette-b2bbb5)]"
								/>
								<span
									class="text-[10px] font-semibold text-[var(--color-palette-99a49e)]"
								>
									%
								</span>
							</div>
						</td>
					</tr>
				{:else}
					<tr>
						<td
							colspan={showCourse ? 5 : 4}
							class="px-6 py-12 text-center"
						>
							<div
								class="text-[13px] font-semibold text-[var(--color-palette-65736c)]"
							>
								All caught up
							</div>
							<div class="mt-1 text-[11px] text-[var(--color-palette-9aa59f)]">
								There are no ungraded upcoming items right now.
							</div>
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</section>
