<script lang="ts">
    import type { ClassroomPerson } from "./classroom";

    type Props = {
        people: ClassroomPerson[];
        joinCode?: string | null;
        showClassCode?: boolean;
    };

    let { people, joinCode = null, showClassCode = false }: Props = $props();
    let teachers = $derived(
        people.filter((person) => person.role === "teacher"),
    );
    let students = $derived(
        people
            .filter((person) => person.role === "student")
            .sort((a, b) => a.name.localeCompare(b.name)),
    );
</script>

<section class="mx-auto max-w-[760px]" aria-labelledby="people-heading">
    <div
        class="mb-5 flex items-end justify-between border-b border-[var(--color-border)] pb-4"
    >
        <div>
            <p
                class="mb-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--color-palette-7b8981)]"
            >
                Class directory
            </p>
            <h2
                id="people-heading"
                class="display-font text-[21px] font-bold text-[var(--color-palette-28352f)]"
            >
                People
            </h2>
        </div>
        <span
            class="text-[11px] font-medium text-[var(--color-palette-7f8a84)]"
        >
            {students.length} students
        </span>
    </div>
    {#if joinCode}
        <section
            class="mb-6 rounded-[12px] border border-[var(--color-border)] bg-[var(--color-surface)] p-4"
            aria-label="Class enrollment code"
        >
            <p
                class="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--color-palette-7b8981)]"
            >
                Class code
            </p>
            {#if showClassCode}
                <p
                    class="mt-1 font-mono text-[20px] font-bold tracking-[0.12em] text-[var(--color-ink)]"
                >
                    {joinCode}
                </p>
            {/if}
            <p class="mt-1 text-[11px] text-[var(--color-ink-muted)]">
                {showClassCode
                    ? "Share this code with students so they can join this class."
                    : "Use Show in the class header to reveal the code."}
            </p>
        </section>
    {/if}
    {#if teachers.length}
        <section class="mb-5" aria-label="Teachers">
            <h3
                class="mb-2 text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--color-palette-77837c)]"
            >
                Teachers
            </h3>
            {#each teachers as person (person.id)}
                <div
                    class="flex items-center gap-3 border-b border-[var(--color-border)] py-3"
                >
                    <span
                        class="grid h-9 w-9 place-items-center rounded-full text-[11px] font-bold text-white"
                        style={`background:${person.color}`}
                    >
                        {person.name
                            .split(" ")
                            .map((part) => part[0])
                            .slice(0, 2)
                            .join("")}
                    </span>
                    <div class="min-w-0 flex-1">
                        <div
                            class="text-[12px] font-semibold text-[var(--color-ink)]"
                        >
                            {person.name}
                        </div>
                        <div
                            class="mt-0.5 text-[10px] text-[var(--color-ink-muted)]"
                        >
                            {person.email}
                        </div>
                    </div>
                    <span
                        class="text-[10px] font-medium text-[var(--color-ink-muted)]"
                    >
                        Teacher
                    </span>
                </div>
            {/each}
        </section>
    {/if}
    <section aria-label="Classmates">
        <h3
            class="mb-2 text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--color-palette-77837c)]"
        >
            Classmates
        </h3>
        {#each students as person (person.id)}
            <div
                class="flex items-center gap-3 border-b border-[var(--color-border)] py-3"
            >
                <span
                    class="grid h-9 w-9 place-items-center rounded-full text-[11px] font-bold text-white"
                    style={`background:${person.color}`}
                >
                    {person.name
                        .split(" ")
                        .map((part) => part[0])
                        .slice(0, 2)
                        .join("")}
                </span>
                <div class="min-w-0 flex-1">
                    <div
                        class="text-[12px] font-semibold text-[var(--color-ink)]"
                    >
                        {person.name}
                    </div>
                    <div
                        class="mt-0.5 text-[10px] text-[var(--color-ink-muted)]"
                    >
                        {person.email}
                    </div>
                </div>
            </div>
        {:else}
            <p class="py-5 text-[11px] text-[var(--color-ink-muted)]">
                No classmates have joined yet.
            </p>
        {/each}
    </section>
</section>
