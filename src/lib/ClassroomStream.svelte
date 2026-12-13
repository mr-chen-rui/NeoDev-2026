<script lang="ts">
    import {
        personById,
        type Classroom,
        type ClassroomPost,
        type ClassworkItem,
    } from "./classroom";

    type Props = {
        classroom: Classroom;
        upcoming: ClassworkItem[];
        onPost: (body: string) => void | Promise<void>;
        onToggleStudentPosting: (enabled: boolean) => void | Promise<void>;
        onViewClasswork: () => void;
        canManagePosting: boolean;
        accountRole: "student" | "teacher" | "admin";
    };

    let {
        classroom,
        upcoming,
        onPost,
        onToggleStudentPosting,
        onViewClasswork,
        canManagePosting,
        accountRole,
    }: Props = $props();
    let draft = $state("");

    function formatDate(value: string) {
        return new Intl.DateTimeFormat("en", {
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
        }).format(new Date(value));
    }

    async function submit(event: SubmitEvent) {
        event.preventDefault();
        if (!draft.trim()) return;
        try {
            await onPost(draft.trim());
            draft = "";
        } catch {
            // The workspace surfaces the API error; retain the draft for retry.
        }
    }

    let posts = $derived(
        [...classroom.posts].sort((a: ClassroomPost, b: ClassroomPost) =>
            b.createdAt.localeCompare(a.createdAt),
        ),
    );
</script>

<div class="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_290px]">
    <div class="space-y-4">
        {#if accountRole !== "student" || classroom.studentsCanPost !== false}
            <form
                class="rounded-xl border border-(--color-border) bg-surface p-4 shadow-[0_1px_2px_rgba(27,39,33,0.05)] sm:p-5"
                onsubmit={submit}
            >
                <div class="flex items-center justify-between gap-3">
                    <div class="flex items-center gap-3">
                        <span
                            class="grid h-9 w-9 place-items-center rounded-full bg-brand text-[12px] font-bold text-white"
                        >
                            MC
                        </span>
                        <label
                            for="class-announcement"
                            class="text-[13px] font-semibold text-ink"
                        >
                            {accountRole === "student"
                                ? "Share with your class"
                                : "Announce something to your class"}
                        </label>
                    </div>
                    {#if canManagePosting}
                        <label
                            class="flex shrink-0 cursor-pointer items-center gap-2 text-[10px] font-semibold text-ink-muted"
                        >
                            <span>Students can post</span>
                            <input
                                type="checkbox"
                                class="h-4 w-8 accent-(--color-brand)"
                                checked={classroom.studentsCanPost !== false}
                                onchange={(event) =>
                                    onToggleStudentPosting(
                                        event.currentTarget.checked,
                                    )}
                            />
                        </label>
                    {/if}
                </div>
                <textarea
                    id="class-announcement"
                    bind:value={draft}
                    rows="2"
                    placeholder="Share an update, resource, or reminder…"
                    class="mt-4 block w-full resize-y rounded-[9px] border border-(--color-border) bg-surface-soft px-3.5 py-3 text-[12px] leading-5 text-ink outline-none placeholder:text-ink-muted focus:border-brand"
                ></textarea>
                <div class="mt-3 flex justify-end">
                    <button
                        type="submit"
                        disabled={!draft.trim()}
                        class="rounded-full bg-brand px-5 py-2 text-[11px] font-bold text-white transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        Post
                    </button>
                </div>
            </form>
        {:else}
            <div
                class="rounded-xl border border-(--color-border) bg-surface px-5 py-4 text-center shadow-[0_1px_2px_rgba(27,39,33,0.05)]"
            >
                <div class="text-[12px] font-semibold text-ink">
                    Student posting is turned off
                </div>
                <p class="mt-1 text-[10px] text-ink-muted">
                    Your teacher has disabled new student posts in this class.
                </p>
            </div>
        {/if}

        {#each posts as post (post.id)}
            {@const author = personById(classroom, post.authorId)}
            <article
                class="rounded-xl border border-(--color-border) bg-surface px-4 py-4 shadow-[0_1px_2px_rgba(27,39,33,0.05)] sm:px-5 sm:py-5"
            >
                <header class="flex items-center gap-3">
                    <span
                        class="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[11px] font-bold text-white"
                        style={`background:${author?.color ?? classroom.color}`}
                    >
                        {author?.name
                            .split(" ")
                            .map((part) => part[0])
                            .slice(0, 2)
                            .join("") ?? "CL"}
                    </span>
                    <div class="min-w-0 flex-1">
                        <div
                            class="truncate text-[12px] font-semibold text-ink"
                        >
                            {author?.name ?? classroom.name}
                        </div>
                        <div class="mt-0.5 text-[10px] text-ink-muted">
                            {author?.role === "teacher" ? "Teacher" : "Student"}
                            · {formatDate(post.createdAt)}
                        </div>
                    </div>
                    <span
                        class="text-[18px] leading-none text-(--color-palette-8b9690)"
                        aria-hidden="true"
                    >
                        ⋮
                    </span>
                </header>
                <p
                    class="mt-4 whitespace-pre-line text-[12px] leading-[1.8] text-ink"
                >
                    {post.body}
                </p>
            </article>
        {:else}
            <div
                class="rounded-xl border border-dashed border-(--color-border) bg-surface px-5 py-10 text-center"
            >
                <div class="text-[13px] font-semibold text-ink">
                    Your class stream is quiet
                </div>
                <p class="mt-1 text-[11px] text-(--color-palette-8b9690)">
                    Share the first update with your class.
                </p>
            </div>
        {/each}
    </div>

    <aside
        class="rounded-xl border border-(--color-border) bg-surface p-4 shadow-[0_1px_2px_rgba(27,39,33,0.05)]"
        aria-labelledby="upcoming-title"
    >
        <div class="flex items-center justify-between gap-2">
            <h2 id="upcoming-title" class="text-[13px] font-semibold text-ink">
                Upcoming
            </h2>
            <button
                class="text-[10px] font-semibold text-brand hover:underline"
                onclick={onViewClasswork}
            >
                View all
            </button>
        </div>
        {#if upcoming.length}
            <div class="mt-2 divide-y divide-line-soft">
                {#each upcoming.slice(0, 4) as item (item.id)}
                    <div class="py-3 first:pt-3 last:pb-1">
                        <div
                            class="text-[11px] font-semibold leading-4 text-(--color-palette-4a5750)"
                        >
                            {item.title}
                        </div>
                        <div
                            class="mt-1 text-[10px] text-(--color-palette-85918a)"
                        >
                            {item.dueDate
                                ? `Due ${formatDate(`${item.dueDate}T12:00:00`)}`
                                : item.topic}
                        </div>
                    </div>
                {/each}
            </div>
        {:else}
            <p class="mt-4 text-[11px] leading-5 text-ink-muted">
                No upcoming classwork. Enjoy the breathing room.
            </p>
        {/if}
        <div
            class="mt-3 border-t border-(--color-border) pt-3 text-[10px] text-(--color-palette-8b9690)"
        >
            {classroom.people.length} people in this class
        </div>
    </aside>
</div>
