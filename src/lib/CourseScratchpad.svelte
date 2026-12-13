<script lang="ts">
	import type { PinnedLink } from "./workspace";

	type Props = {
		notes: string;
		links: PinnedLink[];
		onNotesChange: (value: string) => void;
		onAddLink: (title: string, url: string) => void;
		onRemoveLink: (id: string) => void;
	};

	let { notes, links, onNotesChange, onAddLink, onRemoveLink }: Props =
		$props();
	let linkTitle = $state("");
	let linkUrl = $state("");
	let linkError = $state("");

	function submitLink(event: SubmitEvent) {
		event.preventDefault();
		try {
			const parsed = new URL(linkUrl);
			if (!["http:", "https:"].includes(parsed.protocol))
				throw new Error("Use an http or https link.");
			onAddLink(linkTitle.trim() || parsed.hostname, parsed.href);
			linkTitle = "";
			linkUrl = "";
			linkError = "";
		} catch {
			linkError = "Enter a valid http or https URL.";
		}
	}
</script>

<section
	class="grid gap-5 rounded-[14px] border border-[var(--color-border)] bg-white p-5 sm:p-6 md:grid-cols-[1.15fr_0.85fr]"
	aria-label="Course scratchpad"
>
	<div>
		<div class="flex items-center justify-between gap-3">
			<div>
				<h2
					class="display-font text-[15px] font-bold text-[var(--color-palette-27342f)]"
				>
					Scratchpad
				</h2>
				<p
					class="mt-0.5 text-[10px] text-[var(--color-palette-96a19b)]"
				>
					Plain text or Markdown
				</p>
			</div>
			<span
				class="text-[10px] font-semibold text-[var(--color-palette-a1aaa5)]"
			>
				Auto-saved
			</span>
		</div>
		<textarea
			aria-label="Course notes"
			value={notes}
			oninput={(event) => onNotesChange(event.currentTarget.value)}
			placeholder="Lecture reminders, questions, ideas…"
			class="mt-3 min-h-[130px] w-full resize-y rounded-[9px] border border-[var(--color-border)] bg-[var(--color-palette-fafbf9)] px-3.5 py-3 text-[12px] leading-6 text-[var(--color-palette-526159)] outline-none placeholder:text-[var(--color-palette-b0b9b3)] focus:border-[var(--color-brand)]"
		></textarea>
	</div>

	<div
		class="border-t border-[var(--color-border)] pt-5 md:border-l md:border-t-0 md:pl-5 md:pt-0"
	>
		<div class="flex items-center justify-between">
			<div>
				<h2
					class="display-font text-[15px] font-bold text-[var(--color-palette-27342f)]"
				>
					Pinned links
				</h2>
				<p
					class="mt-0.5 text-[10px] text-[var(--color-palette-96a19b)]"
				>
					Keep course resources close
				</p>
			</div>
			<span
				class="rounded-full bg-[var(--color-palette-f3f6f3)] px-2 py-1 text-[10px] font-bold text-[var(--color-palette-829088)]"
			>
				{links.length}
			</span>
		</div>
		<div class="mt-3 space-y-1.5">
			{#each links as link (link.id)}
				<div
					class="group flex items-center gap-2 rounded-[8px] px-2 py-2 transition hover:bg-[var(--color-palette-f7f9f6)]"
				>
					<span
						class="grid h-7 w-7 shrink-0 place-items-center rounded-[7px] bg-[var(--color-palette-eff5f1)] text-[12px] font-bold text-[var(--color-palette-52806e)]"
						aria-hidden="true"
					>
						↗
					</span>
					<a
						href={link.url}
						target="_blank"
						rel="noreferrer"
						class="min-w-0 flex-1 truncate text-[11px] font-semibold text-[var(--color-palette-53645b)] hover:text-[var(--color-brand)]"
					>
						{link.title}
					</a>
					<button
						aria-label={`Remove ${link.title}`}
						title="Remove link"
						onclick={() => onRemoveLink(link.id)}
						class="grid h-6 w-6 shrink-0 place-items-center rounded text-sm text-[var(--color-palette-a0aaa4)] opacity-100 transition hover:bg-[var(--color-palette-fcefeb)] hover:text-[var(--color-palette-b66851)] md:opacity-0 md:group-hover:opacity-100"
					>
						×
					</button>
				</div>
			{:else}
				<p
					class="px-2 py-3 text-[11px] text-[var(--color-palette-a0aaa4)]"
				>
					No pinned links yet.
				</p>
			{/each}
		</div>
		<form
			class="mt-3 border-t border-[var(--color-border)] pt-3"
			onsubmit={submitLink}
		>
			<div class="grid grid-cols-[0.8fr_1.2fr_auto] gap-1.5">
				<input
					aria-label="Link title"
					bind:value={linkTitle}
					placeholder="Title"
					class="min-w-0 rounded-md border border-[var(--color-border)] px-2 py-2 text-[10px] outline-none focus:border-[var(--color-brand)]"
				/>
				<input
					aria-label="Link URL"
					bind:value={linkUrl}
					type="url"
					required
					placeholder="https://…"
					class="min-w-0 rounded-md border border-[var(--color-border)] px-2 py-2 text-[10px] outline-none focus:border-[var(--color-brand)]"
				/>
				<button
					aria-label="Pin link"
					title="Pin link"
					type="submit"
					class="grid w-8 place-items-center rounded-md bg-[var(--color-brand)] text-lg leading-none text-white transition hover:bg-[var(--color-brand-hover)]"
				>
					+
				</button>
			</div>
			{#if linkError}<p
					class="mt-1.5 text-[10px] text-[var(--color-palette-b66851)]"
				>
					{linkError}
				</p>{/if}
		</form>
	</div>
</section>
