<script lang="ts">
	import type { ClassworkItem } from "./classroom";

	type Props = {
		items: ClassworkItem[];
		canCreate: boolean;
		onCreate: (item: Omit<ClassworkItem, "id">) => void | Promise<void>;
	};

	let { items, canCreate, onCreate }: Props = $props();
	let creating = $state(false);
	let saving = $state(false);
	let submitError = $state("");
	let title = $state("");
	let description = $state("");
	let googleDocUrl = $state("");
	let dueDate = $state("");
	let topic = $state("Classwork");

	function formatDate(value: string) {
		return new Intl.DateTimeFormat("en", {
			weekday: "short",
			month: "short",
			day: "numeric",
		}).format(new Date(`${value}T12:00:00`));
	}

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (!title.trim() || saving) return;
		saving = true;
		submitError = "";
		try {
			await onCreate({
				title: title.trim(),
				description: description.trim(),
				googleDocUrl: googleDocUrl.trim() || null,
				dueDate: dueDate || null,
				topic: topic.trim() || "Classwork",
			});
			title = "";
			description = "";
			googleDocUrl = "";
			dueDate = "";
			topic = "Classwork";
			creating = false;
		} catch (error) {
			submitError =
				error instanceof Error
					? error.message
					: "Could not publish classwork.";
		} finally {
			saving = false;
		}
	}
</script>

<section aria-labelledby="classwork-heading">
	<div class="mb-4 flex flex-wrap items-end justify-between gap-3">
		<div>
			<p
				class="mb-1 text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted"
			>
				Materials and assignments
			</p>
			<h2
				id="classwork-heading"
				class="display-font text-[21px] font-bold text-ink-strong"
			>
				Classwork
			</h2>
		</div>
		{#if canCreate}<button
				class="inline-flex items-center gap-2 rounded-full bg-[var(--color-brand)] px-4 py-2.5 text-[11px] font-bold text-[var(--color-canvas)] transition hover:bg-[var(--color-brand-hover)]"
				onclick={() => (creating = !creating)}
			>
				<span class="text-base leading-none" aria-hidden="true">
					+
				</span>Create classwork
			</button>{/if}
	</div>

	{#if creating}
		<form
			class="mb-4 rounded-[12px] border border-(--color-border) bg-surface p-4 shadow-[0_1px_2px_rgba(27,39,33,0.05)] sm:p-5"
			onsubmit={submit}
		>
			{#if submitError}<p
					class="mb-3 rounded-md bg-(--color-palette-fff1ed) px-3 py-2 text-[12px] text-(--color-palette-a94834)"
					role="alert"
				>
					{submitError}
				</p>{/if}
			<div class="grid gap-3 sm:grid-cols-2">
				<label
					class="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted sm:col-span-2"
				>
					Title<input
						bind:value={title}
						required
						maxlength="90"
						placeholder="Name this assignment or resource"
						class="mt-1.5 block w-full rounded-md border border-(--color-border) bg-surface px-3 py-2.5 text-[12px] font-medium normal-case tracking-normal text-ink outline-none focus:border-brand"
					/>
				</label>
				<label
					class="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted"
				>
					Topic<input
						bind:value={topic}
						maxlength="40"
						placeholder="e.g. Week 4"
						class="mt-1.5 block w-full rounded-md border border-(--color-border) bg-surface px-3 py-2.5 text-[12px] font-medium normal-case tracking-normal text-ink outline-none focus:border-brand"
					/>
				</label>
				<label
					class="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted"
				>
					Due date<input
						bind:value={dueDate}
						type="date"
						placeholder="Select due date"
						class="mt-1.5 block w-full rounded-md border border-(--color-border) bg-surface px-3 py-2.5 text-[12px] font-medium normal-case tracking-normal text-ink outline-none focus:border-brand"
					/>
				</label>
				<label
					class="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted sm:col-span-2"
				>
					Instructions<textarea
						bind:value={description}
						rows="3"
						placeholder="Add details for your class…"
						class="mt-1.5 block w-full resize-y rounded-md border border-(--color-border) bg-surface px-3 py-2.5 text-[12px] font-medium normal-case tracking-normal text-ink outline-none focus:border-brand"
					></textarea>
				</label>
				<label
					class="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted sm:col-span-2"
				>
					Google Docs template URL<input
						bind:value={googleDocUrl}
						type="url"
						placeholder="https://docs.google.com/document/d/…"
						class="mt-1.5 block w-full rounded-md border border-(--color-border) bg-surface px-3 py-2.5 text-[12px] font-medium normal-case tracking-normal text-ink outline-none focus:border-brand"
					/>
					<span
						class="mt-1 block text-[10px] font-medium normal-case tracking-normal text-ink-muted"
					>
						Students will be able to create their own copy in Google
						Drive.
					</span>
				</label>
			</div>
			<div class="mt-3 flex justify-end gap-2">
				<button
					type="button"
					class="rounded-full px-4 py-2 text-[11px] font-semibold text-ink-muted hover:bg-surface-muted"
					onclick={() => (creating = false)}
				>
					Cancel
				</button>
				<button
					type="submit"
					class="rounded-full bg-[var(--color-brand)] px-4 py-2 text-[11px] font-bold text-[var(--color-canvas)] hover:bg-[var(--color-brand-hover)]"
				>
					Publish
				</button>
			</div>
		</form>
	{/if}

	<div class="space-y-2">
		{#each items as item (item.id)}
			<article
				class="flex items-start gap-3 rounded-[11px] border border-(--color-border) bg-surface px-4 py-4 shadow-[0_1px_2px_rgba(27,39,33,0.04)] sm:items-center"
			>
				<span
					class="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-(--color-palette-e8f1ed) text-[16px] text-(--color-palette-347360)"
					aria-hidden="true"
				>
					▤
				</span>
				<div class="min-w-0 flex-1">
					<div class="flex flex-wrap items-center gap-x-2 gap-y-1">
						<h3 class="text-[12px] font-semibold text-ink">
							{item.title}
						</h3>
						<span
							class="rounded-full bg-(--color-palette-f0f3f1) px-2 py-0.5 text-[9px] font-semibold text-(--color-palette-748078)"
						>
							{item.topic}
						</span>
					</div>
					{#if item.description}<p
							class="mt-1.5 whitespace-pre-line text-[11px] leading-5 text-(--color-palette-77837c)"
						>
							{item.description}
						</p>{/if}
					{#if item.googleDocUrl}
						<a
							href={canCreate
								? item.googleDocUrl
								: item.googleDocUrl.replace(
										/\/edit(?:[?#].*)?$/,
										"/copy",
									)}
							target="_blank"
							rel="noopener noreferrer"
							class="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-(--color-brand) underline underline-offset-2"
						>
							{canCreate
								? "Open Google Doc"
								: "Make your own copy"}
							<span aria-hidden="true">↗</span>
						</a>
					{/if}
				</div>
				<div
					class="shrink-0 text-right text-[10px] font-medium text-(--color-palette-748078)"
				>
					{#if item.score !== undefined && item.score !== null}
						<div class="font-bold text-(--color-brand)">
							{item.score}%
						</div>
					{:else if item.submitted}
						<div
							class="font-semibold text-(--color-palette-477361)"
						>
							Submitted
						</div>
					{/if}
					{#if item.dueDate}
						<div>{`Due ${formatDate(item.dueDate)}`}</div>
					{:else}
						<div>Resource</div>
					{/if}
				</div>
			</article>
		{:else}
			<div
				class="rounded-[12px] border border-dashed border-(--color-border) bg-surface px-5 py-12 text-center"
			>
				<div class="text-[13px] font-semibold text-ink">
					No classwork yet
				</div>
				<p class="mt-1 text-[11px] text-(--color-palette-8b9690)">
					Publish an assignment or add a resource for this class.
				</p>
			</div>
		{/each}
	</div>
</section>
