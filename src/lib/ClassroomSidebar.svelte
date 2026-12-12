<script lang="ts">
    import type { Classroom } from "./classroom";

    type Props = {
        classrooms: Classroom[];
        activeClassroomId: string;
        isHome: boolean;
        canCreate: boolean;
        onCreate: (name: string, color: string) => void;
    };

    let { classrooms, activeClassroomId, isHome, canCreate, onCreate }: Props = $props();
    let creating = $state(false);
    let name = $state("");
    let color = $state("#39796c");

    function submit(event: SubmitEvent) {
        event.preventDefault();
        if (!name.trim()) return;
        onCreate(name.trim(), color);
        name = "";
        creating = false;
    }
</script>

<aside
    class="flex w-full shrink-0 flex-col border-b border-[#e1e5e3] bg-white lg:sticky lg:top-0 lg:h-screen lg:w-[272px] lg:border-b-0 lg:border-r"
>
    <div class="flex items-center gap-3 px-5 py-5 lg:px-6 lg:py-6">
        <a
            href="/"
            class="flex items-center gap-3 no-underline"
            aria-label="NEOLEARN home"
        >
            <span
                class="grid h-9 w-9 place-items-center rounded-[11px] bg-[#286c5d] text-[16px] font-bold text-white"
            >
                n.
            </span>
            <span
                class="display-font text-[15px] font-extrabold tracking-[0.04em] text-[#24312d]"
            >
                NEOLEARN
            </span>
        </a>
    </div>

    <nav
        class="thin-scrollbar flex flex-wrap gap-1 overflow-x-auto px-3 pb-3 lg:block lg:flex-1 lg:overflow-y-auto lg:px-3"
        aria-label="Classroom navigation"
    >
        <a
            href="/"
            class={`flex min-h-11 shrink-0 items-center gap-3 rounded-full px-4 text-left text-[13px] font-semibold transition-colors lg:w-full ${isHome ? "bg-[#e6f4ea] text-[#1f513f]" : "text-[#56645d] hover:bg-[#f1f3f2]"}`}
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
            class="hidden px-4 pb-2 pt-7 text-[10px] font-bold uppercase tracking-[0.12em] text-[#818a85] lg:block"
        >
            Enrolled classes
        </div>
        {#each classrooms as classroom (classroom.id)}
            <a
                href={`/class/${encodeURIComponent(classroom.id)}`}
                class={`flex min-h-11 shrink-0 items-center gap-3 rounded-full px-3 text-left text-[12px] font-medium transition-colors lg:w-full ${!isHome && activeClassroomId === classroom.id ? "bg-[#e6f4ea] text-[#1f513f]" : "text-[#56645d] hover:bg-[#f1f3f2]"}`}
            >
                <span
                    class="grid h-7 w-7 shrink-0 place-items-center rounded-full text-[10px] font-bold text-white"
                    style={`background:${classroom.color}`}
                >
                    {classroom.subject.slice(0, 1)}
                </span>
                <span class="min-w-0 flex-1 truncate">{classroom.name}</span>
                {#if !isHome && activeClassroomId === classroom.id}<span
                        class="h-1.5 w-1.5 rounded-full bg-[#286c5d]"
                    ></span>{/if}
            </a>
        {/each}

        {#if creating && canCreate}
            <form
                class="basis-full rounded-[12px] border border-[#dfe5e1] bg-[#f8faf8] p-3 lg:mt-3"
                onsubmit={submit}
            >
                <label
                    for="class-name"
                    class="mb-1.5 block text-[11px] font-semibold text-[#56645d]"
                >
                    Class name
                </label>
                <input
                    id="class-name"
                    bind:value={name}
                    maxlength="40"
                    required
                    placeholder="e.g. Chemistry 101"
                    class="w-full rounded-md border border-[#d8dfda] bg-white px-2.5 py-2 text-xs outline-none focus:border-[#57927e]"
                />
                <div class="mt-3 flex items-center justify-between">
                    <label
                        for="class-color"
                        class="text-[11px] font-semibold text-[#56645d]"
                    >
                        Class color
                    </label>
                    <input
                        id="class-color"
                        type="color"
                        bind:value={color}
                        class="h-7 w-9 cursor-pointer border-0 bg-transparent p-0"
                    />
                </div>
                <div class="mt-3 flex gap-2">
                    <button
                        type="submit"
                        class="rounded-full bg-[#286c5d] px-4 py-2 text-[11px] font-bold text-white hover:bg-[#205b4f]"
                    >
                        Create
                    </button>
                    <button
                        type="button"
                        class="rounded-full px-3 py-2 text-[11px] font-semibold text-[#66736d] hover:bg-[#edf1ee]"
                        onclick={() => (creating = false)}
                    >
                        Cancel
                    </button>
                </div>
            </form>
        {/if}
    </nav>

    <div class="hidden border-t border-[#e7ebe8] px-4 py-4 lg:block">
        {#if canCreate && !creating}
            <button
                class="flex min-h-10 w-full items-center gap-3 rounded-full px-3 text-left text-[12px] font-semibold text-[#56645d] transition hover:bg-[#f1f3f2]"
                onclick={() => (creating = true)}
            >
                <span
                    class="grid h-6 w-6 place-items-center rounded-full border border-[#b8c2bc] text-[16px] leading-none"
                >
                    +
                </span>
                Create class
            </button>
        {/if}
    </div>
    {#if canCreate && !creating}
        <button
            class="flex min-h-10 items-center gap-2 px-5 pb-4 text-[12px] font-semibold text-[#56645d] lg:hidden"
            onclick={() => (creating = true)}
        >
            <span class="text-base">+</span>Create class
        </button>
    {/if}
</aside>
