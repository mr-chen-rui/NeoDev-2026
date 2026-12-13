<script lang="ts">
    import type { Classroom } from "./classroom";
    import { CLASS_COLOR_OPTIONS } from "./class-colors";

    type Props = {
        classrooms: Classroom[];
        activeClassroomId: string;
        isHome: boolean;
        canCreate: boolean;
        onCreate: (name: string, color: string) => void;
    };

    let { classrooms, activeClassroomId, isHome, canCreate, onCreate }: Props =
        $props();
    let creating = $state(false);
    let name = $state("");
    let color = $state<string>(CLASS_COLOR_OPTIONS[0].value);
    function submit(event: SubmitEvent) {
        event.preventDefault();
        if (!name.trim()) return;
        onCreate(name.trim(), color);
        name = "";
        creating = false;
    }
</script>

<aside
    class="flex w-full shrink-0 flex-col border-b border-(--color-border) bg-surface lg:sticky lg:top-0 lg:h-screen lg:w-68 lg:border-b-0 lg:border-r"
>
    <div class="flex items-center gap-3 px-5 py-5 lg:px-6 lg:py-6">
        <a
            href="/class/"
            class="flex items-center gap-3 no-underline"
            aria-label="NeoLearn Home"
        >
            <img src="/icon.png" alt="" class="h-9 w-9 object-contain" />
            <span
                class="display-font text-[15px] font-extrabold tracking-[0.04em] text-ink-strong"
            >
                NeoLearn
            </span>
        </a>
    </div>

    <nav
        class="thin-scrollbar flex flex-wrap gap-1 overflow-x-auto px-3 pb-3 lg:block lg:flex-1 lg:overflow-y-auto lg:px-3"
        aria-label="Classroom navigation"
    >
        <a
            href="/class/"
            class={`flex min-h-11 shrink-0 items-center gap-3 rounded-full px-4 text-left text-[13px] font-semibold transition-colors lg:w-full ${isHome ? "bg-brand-soft text-brand-ink" : "text-ink hover:bg-surface-muted"}`}
        >
            <span
                class="grid h-5 w-5 place-items-center text-base"
                aria-hidden="true"
            >
                ⌂
            </span>
            <span>Home</span>
        </a>

        <div
            class="hidden px-4 pb-2 pt-7 text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted lg:block"
        >
            Enrolled classes
        </div>
        {#each classrooms as classroom (classroom.id)}
            <a
                href={`/class/${encodeURIComponent(classroom.id)}`}
                class={`flex min-h-11 shrink-0 items-center gap-3 px-3 text-left text-[12px] font-medium transition-colors lg:w-full ${!isHome && activeClassroomId === classroom.id ? "bg-brand-soft text-brand-ink" : "text-ink hover:bg-surface-muted"}`}
            >
                {#if !isHome && activeClassroomId === classroom.id}
                    <span
                        class="grid h-7 w-1 shrink-0"
                        style={`background:${classroom.color}`}
                    ></span>
                {/if}
                <span
                    class="grid h-7 w-7 shrink-0 rounded place-items-center text-[10px] font-bold text-white"
                    style={`background:${classroom.color}`}
                >
                    {classroom.subject.slice(0, 1)}
                </span>
                <span class="min-w-0 flex-1 truncate">{classroom.name}</span>
                {#if !isHome && activeClassroomId === classroom.id}<span
                        class="h-1.5 w-1.5 bg-brand"
                    ></span>{/if}
            </a>
        {/each}

        {#if creating && canCreate}
            <form
                class="basis-full rounded-xl border border-(--color-border) bg-surface-soft p-3 lg:mt-3"
                onsubmit={submit}
            >
                <label
                    for="class-name"
                    class="mb-1.5 block text-[11px] font-semibold text-ink"
                >
                    Class name
                </label>
                <input
                    id="class-name"
                    bind:value={name}
                    maxlength="40"
                    required
                    placeholder="e.g. Chemistry 101"
                    class="w-full rounded-md border border-(--color-border) bg-surface px-2.5 py-2 text-xs outline-none focus:border-brand"
                />
                <fieldset class="mt-3">
                    <legend class="mb-2 text-[11px] font-semibold text-ink">
                        Class color
                    </legend>
                    <div
                        class="flex flex-wrap gap-2"
                        role="radiogroup"
                        aria-label="Class color"
                    >
                        {#each CLASS_COLOR_OPTIONS as option}
                            <button
                                type="button"
                                role="radio"
                                aria-checked={color === option.value}
                                aria-label={option.name}
                                title={option.name}
                                class={`h-7 w-7 rounded-full border-2 transition-transform hover:scale-110 ${color === option.value ? "border-ink ring-2 ring-offset-1 ring-(--color-palette-b8c2bc)" : "border-white shadow-[0_0_0_1px_var(--color-palette-b8c2bc)]"}`}
                                style={`background:${option.value}`}
                                onclick={() => (color = option.value)}
                            ></button>
                        {/each}
                    </div>
                </fieldset>
                <div class="mt-3 flex gap-2">
                    <button
                        type="submit"
                        class="rounded-full bg-brand px-4 py-2 text-[11px] font-bold text-white hover:bg-brand-hover"
                    >
                        Create
                    </button>
                    <button
                        type="button"
                        class="rounded-full px-3 py-2 text-[11px] font-semibold text-ink-muted hover:bg-surface-muted"
                        onclick={() => (creating = false)}
                    >
                        Cancel
                    </button>
                </div>
            </form>
        {/if}
    </nav>

    <div class="hidden border-t border-(--color-border) px-4 py-4 lg:block">
        {#if canCreate && !creating}
            <button
                class="flex min-h-10 w-full items-center gap-3 rounded-full px-3 text-left text-[12px] font-semibold text-ink transition hover:bg-surface-muted"
                onclick={() => (creating = true)}
            >
                <span
                    class="grid h-6 w-6 place-items-center rounded-full border border-(--color-border) text-[16px] leading-none"
                >
                    +
                </span>
                Create class
            </button>
        {/if}
    </div>
    {#if canCreate && !creating}
        <button
            class="flex min-h-10 items-center gap-2 px-5 pb-4 text-[12px] font-semibold text-ink lg:hidden"
            onclick={() => (creating = true)}
        >
            <span class="text-base">+</span>Create class
        </button>
    {/if}
</aside>
