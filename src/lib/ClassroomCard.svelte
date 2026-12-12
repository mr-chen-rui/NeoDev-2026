<script lang="ts">
    import type { Classroom, ClassworkItem } from "./classroom";

    type Props = {
        classroom: Classroom;
        nextItem: ClassworkItem | null;
    };

    let { classroom, nextItem }: Props = $props();

    function formatDate(value: string) {
        return new Intl.DateTimeFormat("en", {
            month: "short",
            day: "numeric",
        }).format(new Date(`${value}T12:00:00`));
    }
</script>

<a
    href={`/class/${encodeURIComponent(classroom.id)}`}
    class="group block overflow-hidden rounded-[12px] border border-line bg-surface text-left text-inherit no-underline shadow-[0_1px_2px_rgba(27,39,33,0.06)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_5px_18px_rgba(27,39,33,0.11)]"
>
    <div
        class="relative h-[120px] overflow-hidden px-5 py-4 text-white"
        style={`background-color:${classroom.color}`}
    >
        <div
            class="absolute inset-0 opacity-[0.12]"
            style="background-image:repeating-linear-gradient(135deg, transparent 0 16px, var(--color-surface) 16px 17px, transparent 17px 33px)"
        ></div>
        <div class="relative">
            <div
                class="display-font max-w-[85%] truncate text-[20px] font-bold leading-tight"
            >
                {classroom.name}
            </div>
            <div class="mt-1 text-[11px] font-medium text-white/85">
                {classroom.subject} · {classroom.section.split("·")[0].trim()}
            </div>
        </div>
        <span
            class="absolute -bottom-4 right-5 grid h-[68px] w-[68px] place-items-center rounded-full border-[5px] border-white/15 bg-white/10 text-[22px] font-bold text-white/75"
        >
            {classroom.subject.slice(0, 1)}
        </span>
    </div>
    <div class="min-h-[108px] px-5 py-4">
        <p
            class="line-clamp-2 min-h-[34px] text-[11px] leading-5 text-ink-muted"
        >
            {classroom.posts[0]?.body ??
                "Your class stream is ready for updates."}
        </p>
        <div
            class="mt-3 flex items-center justify-between border-t border-line-soft pt-3 text-[10px] font-semibold text-ink-muted"
        >
            <span>{classroom.people.length} people</span>
            {#if nextItem?.dueDate}
                <span class="text-brand">
                    Due {formatDate(nextItem.dueDate)}
                </span>
            {:else}
                <span>Open class <span aria-hidden="true">→</span></span>
            {/if}
        </div>
    </div>
</a>
