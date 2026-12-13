<script lang="ts">
	type Props = {
		average: number | null;
		earned: number;
		remainingWeight: number;
		needed: number | null;
		target: number;
		onTargetChange: (value: number) => void;
	};

	let {
		average,
		earned,
		remainingWeight,
		needed,
		target,
		onTargetChange,
	}: Props = $props();
</script>

<section
	class="rounded-[14px] border border-[var(--color-border)] bg-white p-5 sm:p-6"
	aria-labelledby="grade-goal-heading"
>
	<div class="flex flex-wrap items-start justify-between gap-4">
		<div>
			<p
				class="mb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--color-palette-8a9790)]"
			>
				Course snapshot
			</p>
			<h2
				id="grade-goal-heading"
				class="display-font text-[17px] font-bold text-[var(--color-palette-27342f)]"
			>
				Grade goal
			</h2>
		</div>
		<div class="text-right">
			<div
				class="display-font text-[28px] font-bold leading-none text-[var(--color-brand)]"
			>
				{average === null ? "—" : `${average.toFixed(1)}%`}
			</div>
			<div
				class="mt-1 text-[10px] font-medium text-[var(--color-palette-89958f)]"
			>
				current average
			</div>
		</div>
	</div>

	<div class="mt-6 grid grid-cols-2 gap-3">
		<div
			class="rounded-[10px] bg-[var(--color-palette-f4f7f4)] px-3.5 py-3"
		>
			<div
				class="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--color-palette-8a9790)]"
			>
				Earned so far
			</div>
			<div
				class="mt-1 display-font text-[18px] font-bold text-[var(--color-palette-34433c)]"
			>
				{earned.toFixed(1)}
				<span
					class="text-[12px] font-medium text-[var(--color-palette-8a9790)]"
				>
					pts
				</span>
			</div>
		</div>
		<div
			class="rounded-[10px] bg-[var(--color-palette-f4f7f4)] px-3.5 py-3"
		>
			<div
				class="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--color-palette-8a9790)]"
			>
				Left to grade
			</div>
			<div
				class="mt-1 display-font text-[18px] font-bold text-[var(--color-palette-34433c)]"
			>
				{remainingWeight.toFixed(0)}<span
					class="text-[12px] font-medium text-[var(--color-palette-8a9790)]"
				>
					%
				</span>
			</div>
		</div>
	</div>

	<div class="mt-6 flex items-center justify-between gap-4">
		<label
			for="target-grade"
			class="text-[12px] font-semibold text-[var(--color-palette-58675f)]"
		>
			Target course grade
		</label>
		<div
			class="flex items-center rounded-[8px] border border-[var(--color-border)] bg-white px-2.5 py-1.5 focus-within:border-[var(--color-brand)]"
		>
			<input
				id="target-grade"
				type="number"
				placeholder="85"
				min="0"
				max="100"
				step="1"
				value={target}
				oninput={(event) =>
					onTargetChange(
						Math.min(
							100,
							Math.max(0, Number(event.currentTarget.value) || 0),
						),
					)}
				class="w-10 bg-transparent text-right text-[13px] font-bold text-[var(--color-palette-31443b)] outline-none"
			/>
			<span
				class="ml-1 text-[12px] font-semibold text-[var(--color-palette-7d8983)]"
			>
				%
			</span>
		</div>
	</div>
	<input
		aria-label="Target course grade slider"
		type="range"
		min="50"
		max="100"
		step="1"
		value={target}
		oninput={(event) => onTargetChange(Number(event.currentTarget.value))}
		class="mt-3 h-1.5 w-full cursor-pointer accent-[var(--color-palette-347b69)]"
	/>
	<div
		class="mt-1 flex justify-between text-[10px] font-medium text-[var(--color-palette-a0aaa4)]"
	>
		<span>50%</span><span>100%</span>
	</div>

	<div
		class="mt-5 flex items-center justify-between gap-4 border-t border-[var(--color-border)] pt-4"
	>
		<div>
			<div
				class="text-[11px] font-semibold text-[var(--color-palette-6d7973)]"
			>
				Average needed on remaining work
			</div>
			<div class="mt-0.5 text-[10px] text-[var(--color-palette-a0aaa4)]">
				Weighted by your syllabus categories
			</div>
		</div>
		<div
			class={`display-font shrink-0 text-[21px] font-extrabold ${needed !== null && needed > 100 ? "text-[var(--color-palette-c36a53)]" : "text-[var(--color-brand)]"}`}
		>
			{remainingWeight === 0
				? average !== null && average >= target
					? "Met"
					: "Done"
				: needed === null
					? "—"
					: `${needed.toFixed(1)}%`}
		</div>
	</div>
</section>
