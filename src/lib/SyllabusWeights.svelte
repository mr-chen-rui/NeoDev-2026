<script lang="ts">
	import type { GradeWeight } from "./workspace";

	type Props = {
		weights: GradeWeight[];
		onWeightChange: (category: string, value: number) => void;
		onAddCategory: (category: string) => void;
	};

	let { weights, onWeightChange, onAddCategory }: Props = $props();
	let adding = $state(false);
	let categoryName = $state("");
	let total = $derived(weights.reduce((sum, item) => sum + item.weight, 0));

	function addCategory(event: SubmitEvent) {
		event.preventDefault();
		const name = categoryName.trim();
		if (
			!name ||
			weights.some(
				(item) => item.category.toLowerCase() === name.toLowerCase(),
			)
		)
			return;
		onAddCategory(name);
		categoryName = "";
		adding = false;
	}
</script>

<section
	class="rounded-[14px] border border-[var(--color-border)] bg-white px-5 py-4 sm:px-6"
	aria-labelledby="syllabus-heading"
>
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div class="flex items-baseline gap-2.5">
			<h2
				id="syllabus-heading"
				class="display-font text-[13px] font-bold text-[var(--color-ink)]"
			>
				Syllabus weights
			</h2>
			<span
				class={`text-[10px] font-bold ${total === 100 ? "text-[var(--color-palette-6b9b81)]" : "text-[var(--color-palette-c27a57)]"}`}
			>
				{total}% total
			</span>
		</div>
		<div class="flex items-center gap-2">
			{#if adding}
				<form class="flex items-center gap-1.5" onsubmit={addCategory}>
					<input
						aria-label="New grade category"
						bind:value={categoryName}
						maxlength="30"
						placeholder="Category name"
						class="w-32 rounded-md border border-[var(--color-border)] px-2 py-1.5 text-[10px] outline-none focus:border-[var(--color-brand)]"
					/>
					<button
						type="submit"
						class="rounded-md bg-[var(--color-brand)] px-2.5 py-1.5 text-[10px] font-bold text-white"
					>
						Add
					</button>
				</form>
			{:else}
				<button
					class="text-[10px] font-bold text-[var(--color-palette-52806e)] hover:text-[var(--color-brand)]"
					onclick={() => (adding = true)}
				>
					+ Add category
				</button>
			{/if}
		</div>
	</div>
	<div class="thin-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
		{#each weights as item (item.category)}
			<label
				class="flex min-w-[145px] flex-1 items-center justify-between gap-2 rounded-[8px] border border-[var(--color-border)] bg-[var(--color-palette-fafbf9)] px-2.5 py-2"
			>
				<span
					class="truncate text-[10px] font-semibold text-[var(--color-palette-697770)]"
					title={item.category}
				>
					{item.category}
				</span>
				<span class="flex items-center gap-0.5">
					<input
						aria-label={`${item.category} syllabus weight`}
						placeholder="1"
						type="number"
						min="0"
						max="100"
						value={item.weight}
						oninput={(event) =>
							onWeightChange(
								item.category,
								Math.min(
									100,
									Math.max(
										0,
										Number(event.currentTarget.value) || 0,
									),
								),
							)}
						class="w-9 bg-transparent text-right text-[11px] font-bold text-[var(--color-palette-3d594d)] outline-none"
					/>
					<span
						class="text-[10px] text-[var(--color-palette-97a29b)]"
					>
						%
					</span>
				</span>
			</label>
		{/each}
	</div>
</section>
