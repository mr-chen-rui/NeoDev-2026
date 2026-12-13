<script lang="ts">
    import type { Course } from "./workspace";
    import { CLASS_COLOR_OPTIONS } from "./class-colors";

    type Props = {
        courses: Course[];
        activeCourseId: string;
        isHome: boolean;
        onSelect: (id: string) => void;
        onHome: () => void;
        onAddCourse: (name: string, color: string) => void;
    };

    let {
        courses,
        activeCourseId,
        isHome,
        onSelect,
        onHome,
        onAddCourse,
    }: Props = $props();
    let adding = $state(false);
    let name = $state("");
    let color = $state<string>(CLASS_COLOR_OPTIONS[0].value);

    function submitCourse(event: SubmitEvent) {
        event.preventDefault();
        if (!name.trim()) return;
        onAddCourse(name.trim(), color);
        name = "";
        adding = false;
    }
</script>

<aside
    class="flex w-full shrink-0 flex-col border-b border-[var(--color-border)] bg-white lg:min-h-screen lg:w-[250px] lg:border-b-0 lg:border-r"
>
    <div
        class="flex items-center justify-between px-5 py-5 lg:px-6 lg:pb-7 lg:pt-7"
    >
        <a
            href="/"
            class="flex items-center gap-3 no-underline"
            aria-label="Home"
        >
            <span
                class="grid h-9 w-9 place-items-center rounded-[12px] bg-[var(--color-brand)] text-lg font-bold text-white"
            >
                d.
            </span>
            <span
                class="display-font text-[16px] font-extrabold tracking-[0.08em] text-[var(--color-palette-24312d)]"
            >
                NeoLearn
            </span>
        </a>
    </div>

    <nav
        class="thin-scrollbar flex flex-wrap gap-2 overflow-x-auto px-4 pb-4 lg:block lg:space-y-1 lg:overflow-visible lg:px-4"
        aria-label="Workspace navigation"
    >
        <button
            class={`flex shrink-0 items-center gap-3 rounded-[10px] px-3 py-2.5 text-left text-[13px] font-semibold transition-colors lg:w-full ${isHome ? "bg-[var(--color-palette-eaf2ee)] text-[var(--color-brand)]" : "text-[var(--color-palette-697771)] hover:bg-[var(--color-palette-f5f7f5)]"}`}
            onclick={onHome}
        >
            <span
                class="grid h-5 w-5 place-items-center text-base"
                aria-hidden="true"
            >
                ◷
            </span>
            <span>Course home</span>
            <span
                class="ml-auto hidden rounded-md bg-white px-1.5 py-0.5 text-[10px] font-bold text-[var(--color-palette-75827b)] lg:inline"
            >
                {courses.reduce(
                    (sum, course) =>
                        sum +
                        course.assignments.filter((item) => item.score === null)
                            .length,
                    0,
                )}
            </span>
        </button>

        <div
            class="hidden px-3 pb-2 pt-7 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--color-palette-9aa59f)] lg:block"
        >
            Courses
        </div>
        {#each courses as course (course.id)}
            <button
                class={`flex shrink-0 items-center gap-3 rounded-[10px] px-3 py-2.5 text-left text-[13px] font-semibold transition-colors lg:w-full ${!isHome && activeCourseId === course.id ? "bg-[var(--color-palette-f1f5f2)] text-[var(--color-palette-293630)]" : "text-[var(--color-palette-697771)] hover:bg-[var(--color-palette-f7f8f6)]"}`}
                onclick={() => onSelect(course.id)}
            >
                <span
                    class="h-[9px] w-[9px] shrink-0 rounded-full"
                    style={`background:${course.color}`}
                ></span>
                <span class="max-w-[170px] truncate">{course.name}</span>
                {#if !isHome && activeCourseId === course.id}<span
                        class="ml-auto h-1.5 w-1.5 rounded-full bg-[var(--color-palette-347b69)]"
                    ></span>{/if}
            </button>
        {/each}

        {#if adding}
            <form
                class="basis-full rounded-[12px] border border-[var(--color-border)] bg-[var(--color-palette-fafbf9)] p-3 shadow-sm lg:mt-2"
                onsubmit={submitCourse}
            >
                <label
                    class="mb-1.5 block text-[11px] font-semibold text-[var(--color-palette-66736d)]"
                    for="new-course-name"
                >
                    Course name
                </label>
                <input
                    id="new-course-name"
                    bind:value={name}
                    maxlength="40"
                    placeholder="e.g. Chemistry 101"
                    class="w-full rounded-md border border-[var(--color-border)] bg-white px-2.5 py-2 text-xs outline-none focus:border-[var(--color-brand)]"
                />
                <fieldset class="mt-3">
                    <legend
                        class="mb-2 text-[11px] font-semibold text-[var(--color-palette-66736d)]"
                    >
                        Color tag
                    </legend>
                    <div
                        class="flex flex-wrap gap-2"
                        role="radiogroup"
                        aria-label="Course color"
                    >
                        {#each CLASS_COLOR_OPTIONS as option}
                            <button
                                type="button"
                                role="radio"
                                aria-checked={color === option.value}
                                aria-label={option.name}
                                title={option.name}
                                class={`h-7 w-7 rounded-full border-2 ${color === option.value ? "border-[var(--color-border)] ring-2 ring-offset-1 ring-[var(--color-palette-b8c2bc)]" : "border-white shadow-[0_0_0_1px_var(--color-palette-b8c2bc)]"}`}
                                style={`background:${option.value}`}
                                onclick={() => (color = option.value)}
                            ></button>
                        {/each}
                    </div>
                </fieldset>
                <div class="mt-3 flex gap-2">
                    <button
                        class="rounded-md bg-[var(--color-brand)] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[var(--color-brand-hover)]"
                        type="submit"
                    >
                        Add course
                    </button>
                    <button
                        class="rounded-md px-2 py-1.5 text-[11px] font-semibold text-[var(--color-palette-718078)] hover:bg-[var(--color-palette-eef2ee)]"
                        type="button"
                        onclick={() => (adding = false)}
                    >
                        Cancel
                    </button>
                </div>
            </form>
        {/if}
    </nav>

    <div class="px-4 pb-4 lg:mt-auto lg:px-4 lg:pb-6">
        {#if !adding}
            <button
                class="flex items-center gap-2 rounded-lg px-3 py-2 text-[12px] font-semibold text-[var(--color-palette-718078)] transition hover:bg-[var(--color-palette-f5f7f5)] hover:text-[var(--color-brand)]"
                onclick={() => (adding = true)}
            >
                <span class="text-lg leading-none" aria-hidden="true">+</span> Add
                a course
            </button>
        {/if}
    </div>
</aside>
