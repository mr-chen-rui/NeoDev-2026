<script lang="ts">
    import { goto } from "$app/navigation";
    import { onMount } from "svelte";
    import ClassroomCard from "./ClassroomCard.svelte";
    import ClassroomSidebar from "./ClassroomSidebar.svelte";
    import ClassroomStream from "./ClassroomStream.svelte";
    import ClassworkBoard from "./ClassworkBoard.svelte";
    import PeopleRoster from "./PeopleRoster.svelte";
    import {
        seedClassrooms,
        upcomingClasswork,
        type Classroom,
        type ClassworkItem,
    } from "./classroom";

    type Props = { classroomId?: string | null };
    let { classroomId = null }: Props = $props();
    type ViewTab = "stream" | "classwork" | "people";
    const storageKey = "neolearn-classrooms";
    let classrooms = $state<Classroom[]>(seedClassrooms);
    let activeClassroomId = $derived(classroomId ?? "");
    let isHome = $derived(classroomId === null);
    let activeTab = $state<ViewTab>("stream");
    let hydrated = $state(false);
    let today = $derived(new Date().toISOString().slice(0, 10));
    let activeClassroom = $derived(
        classrooms.find((classroom) => classroom.id === activeClassroomId) ??
            null,
    );
    let allUpcoming = $derived(upcomingClasswork(classrooms, today));
    let currentUpcoming = $derived(
        activeClassroom
            ? upcomingClasswork([activeClassroom], today).map((row) => row.item)
            : [],
    );

    function isClassroomList(value: unknown): value is Classroom[] {
        return (
            Array.isArray(value) &&
            value.every(
                (classroom) =>
                    typeof classroom?.id === "string" &&
                    typeof classroom.name === "string" &&
                    typeof classroom.subject === "string" &&
                    typeof classroom.color === "string" &&
                    Array.isArray(classroom.people) &&
                    Array.isArray(classroom.posts) &&
                    Array.isArray(classroom.classwork),
            )
        );
    }

    onMount(() => {
        try {
            const saved = localStorage.getItem(storageKey);
            if (saved) {
                const parsed: unknown = JSON.parse(saved);
                if (isClassroomList(parsed)) classrooms = parsed;
            }
        } catch {
            localStorage.removeItem(storageKey);
        }
        hydrated = true;
    });

    $effect(() => {
        if (hydrated)
            localStorage.setItem(storageKey, JSON.stringify(classrooms));
    });

    function selectClassroom(id: string) {
        activeTab = "stream";
        void goto(`/class/${encodeURIComponent(id)}`);
    }

    function createClass(name: string, color: string) {
        const id = globalThis.crypto?.randomUUID?.() ?? `class-${Date.now()}`;
        const teacherId = `teacher-${id}`;
        const teacher = {
            id: teacherId,
            name: "Class teacher",
            email: "teacher@example.edu",
            role: "teacher" as const,
            color,
        };
        const classroom: Classroom = {
            id,
            name,
            subject: name.split(/\s+/)[0] || "Class",
            section: "New class",
            room: "Room not set",
            color,
            teacherId,
            people: [teacher],
            posts: [],
            classwork: [],
        };
        classrooms = [...classrooms, classroom];
        if (hydrated)
            localStorage.setItem(storageKey, JSON.stringify(classrooms));
        selectClassroom(id);
    }

    function postToClassroom(body: string) {
        if (!activeClassroom) return;
        const post = {
            id: globalThis.crypto?.randomUUID?.() ?? `post-${Date.now()}`,
            authorId: activeClassroom.teacherId,
            body,
            createdAt: new Date().toISOString(),
        };
        classrooms = classrooms.map((classroom) =>
            classroom.id === activeClassroom.id
                ? { ...classroom, posts: [post, ...classroom.posts] }
                : classroom,
        );
    }

    function publishClasswork(item: Omit<ClassworkItem, "id">) {
        if (!activeClassroom) return;
        const classwork = {
            ...item,
            id: globalThis.crypto?.randomUUID?.() ?? `work-${Date.now()}`,
        };
        classrooms = classrooms.map((classroom) =>
            classroom.id === activeClassroom.id
                ? {
                      ...classroom,
                      classwork: [...classroom.classwork, classwork],
                  }
                : classroom,
        );
    }

    function itemsFor(classroom: Classroom) {
        return [...classroom.classwork].sort((a, b) => {
            if (!a.dueDate) return 1;
            if (!b.dueDate) return -1;
            return a.dueDate.localeCompare(b.dueDate);
        });
    }
</script>

<svelte:head>
    <title>NEOLEARN - Classrooms</title>
    <meta
        name="description"
        content="A shared classroom space for class updates, materials, and assignments."
    />
</svelte:head>

<div class="min-h-screen bg-canvas lg:flex">
    <ClassroomSidebar
        {classrooms}
        {activeClassroomId}
        {isHome}
        onCreate={createClass}
    />

    <main class="min-w-0 flex-1">
        <div
            class="mx-auto max-w-[1420px] px-4 pb-10 pt-5 sm:px-7 sm:pt-7 xl:px-10"
        >
            <header
                class="mb-7 flex min-h-10 items-center justify-between gap-4 border-b border-line pb-4"
            >
                <div
                    class="flex items-center gap-2 text-[11px] font-medium text-ink-muted"
                >
                    <span>Classes</span><span class="text-ink-muted">/</span>
                    <span class="font-semibold text-ink">
                        {isHome ? "Home" : activeClassroom?.name}
                    </span>
                </div>
                <div
                    class="flex items-center gap-2 text-[11px] font-medium text-ink-muted"
                >
                    <span class="hidden sm:inline">Fall 2026</span>
                    <span
                        class="grid h-8 w-8 place-items-center rounded-full bg-brand-soft text-[10px] font-bold text-brand-ink"
                        aria-label="Classroom account"
                    >
                        DW
                    </span>
                </div>
            </header>

            {#if isHome}
                <div
                    class="mb-6 flex flex-wrap items-end justify-between gap-3"
                >
                    <div>
                        <p
                            class="mb-1.5 text-[10px] font-bold uppercase tracking-[0.13em] text-ink-muted"
                        >
                            Your learning space
                        </p>
                        <h1
                            class="display-font text-[27px] font-bold leading-tight text-ink-strong sm:text-[31px]"
                        >
                            Classes
                        </h1>
                        <p class="mt-1.5 text-[12px] text-ink-muted">
                            Pick up where your classes are happening.
                        </p>
                    </div>
                    <div class="text-[11px] font-medium text-ink-muted">
                        {classrooms.length} enrolled {classrooms.length === 1
                            ? "class"
                            : "classes"}
                    </div>
                </div>

                <div
                    class="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_290px]"
                >
                    <section aria-labelledby="your-classes-heading">
                        <div class="mb-3 flex items-center justify-between">
                            <h2
                                id="your-classes-heading"
                                class="text-[13px] font-semibold text-ink"
                            >
                                Enrolled classes
                            </h2>
                        </div>
                        <div class="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
                            {#each classrooms as classroom (classroom.id)}
                                {@const nextItem =
                                    allUpcoming.find(
                                        (row) =>
                                            row.classroom.id === classroom.id,
                                    )?.item ?? null}
                                <ClassroomCard {classroom} {nextItem} />
                            {/each}
                        </div>
                        {#if classrooms.length === 0}
                            <div
                                class="rounded-[12px] border border-dashed border-line bg-surface px-6 py-14 text-center"
                            >
                                <p class="text-[13px] font-semibold text-ink">
                                    No classes yet
                                </p>
                                <p class="mt-1 text-[11px] text-ink-muted">
                                    Create a class from the sidebar to get
                                    started.
                                </p>
                            </div>
                        {/if}
                    </section>

                    <aside
                        class="rounded-[12px] border border-line bg-surface p-4 shadow-[0_1px_2px_rgba(27,39,33,0.05)]"
                        aria-labelledby="home-upcoming-heading"
                    >
                        <div
                            class="flex items-center justify-between gap-2 border-b border-line-soft pb-3"
                        >
                            <h2
                                id="home-upcoming-heading"
                                class="text-[13px] font-semibold text-ink"
                            >
                                Upcoming
                            </h2>
                            <span class="text-[10px] text-ink-muted">
                                Next 7 days
                            </span>
                        </div>
                        {#if allUpcoming.length}
                            <div class="divide-y divide-line-soft">
                                {#each allUpcoming.slice(0, 6) as row (`${row.classroom.id}-${row.item.id}`)}
                                    <button
                                        class="flex w-full items-start gap-3 py-3 text-left transition hover:bg-[#fafbfa]"
                                        onclick={() =>
                                            selectClassroom(row.classroom.id)}
                                    >
                                        <span
                                            class="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                                            style={`background:${row.classroom.color}`}
                                        ></span>
                                        <span class="min-w-0 flex-1">
                                            <span
                                                class="block truncate text-[11px] font-semibold text-[#4a5750]"
                                            >
                                                {row.item.title}
                                            </span>
                                            <span
                                                class="mt-1 block truncate text-[10px] text-[#89938d]"
                                            >
                                                {row.classroom.name}
                                            </span>
                                        </span>
                                        <span
                                            class="shrink-0 text-[10px] font-medium text-[#6c7972]"
                                        >
                                            {row.item.dueDate
                                                ? new Intl.DateTimeFormat(
                                                      "en",
                                                      {
                                                          month: "short",
                                                          day: "numeric",
                                                      },
                                                  ).format(
                                                      new Date(
                                                          `${row.item.dueDate}T12:00:00`,
                                                      ),
                                                  )
                                                : ""}
                                        </span>
                                    </button>
                                {/each}
                            </div>
                        {:else}
                            <p
                                class="py-5 text-[11px] leading-5 text-[#87918b]"
                            >
                                Nothing due soon. Your classes are all caught
                                up.
                            </p>
                        {/if}
                    </aside>
                </div>
            {:else if activeClassroom}
                <section
                    class="relative mb-5 min-h-[190px] overflow-hidden rounded-[12px] px-5 py-5 text-white sm:px-8 sm:py-7"
                    style={`background-color:${activeClassroom.color}`}
                >
                    <div
                        class="absolute inset-0 opacity-[0.11]"
                        style="background-image:repeating-linear-gradient(135deg, transparent 0 18px, #fff 18px 19px, transparent 19px 37px)"
                    ></div>
                    <div
                        class="relative flex min-h-[145px] flex-col justify-between"
                    >
                        <div>
                            <p
                                class="text-[10px] font-semibold uppercase tracking-[0.14em] text-white/80"
                            >
                                {activeClassroom.subject} · {activeClassroom.section}
                            </p>
                            <h1
                                class="display-font mt-2 max-w-[85%] text-[27px] font-bold leading-tight sm:text-[34px]"
                            >
                                {activeClassroom.name}
                            </h1>
                        </div>
                        <div
                            class="flex flex-wrap items-end justify-between gap-3"
                        >
                            <div class="text-[11px] font-medium text-white/85">
                                {activeClassroom.room}
                            </div>
                            <div
                                class="hidden text-right text-[11px] font-medium text-white/85 sm:block"
                            >
                                {activeClassroom.people.length} people
                            </div>
                        </div>
                    </div>
                </section>

                <nav
                    class="thin-scrollbar mb-6 flex gap-1 overflow-x-auto border-b border-[#dfe4e1]"
                    aria-label="Classroom sections"
                >
                    {#each [{ id: "stream", label: "Stream" }, { id: "classwork", label: "Classwork" }, { id: "people", label: "People" }] as tab (tab.id)}
                        <button
                            class={`relative shrink-0 px-4 py-3 text-[12px] font-semibold transition-colors ${activeTab === tab.id ? "text-[#286c5d]" : "text-[#77837c] hover:text-[#45534b]"}`}
                            aria-current={activeTab === tab.id
                                ? "page"
                                : undefined}
                            onclick={() => (activeTab = tab.id as ViewTab)}
                        >
                            {tab.label}
                            {#if activeTab === tab.id}<span
                                    class="absolute inset-x-2 bottom-0 h-[3px] rounded-t-full bg-[#347b69]"
                                ></span>{/if}
                        </button>
                    {/each}
                </nav>

                {#if activeTab === "stream"}
                    <ClassroomStream
                        classroom={activeClassroom}
                        upcoming={currentUpcoming}
                        onPost={postToClassroom}
                        onViewClasswork={() => (activeTab = "classwork")}
                    />
                {:else if activeTab === "classwork"}
                    <ClassworkBoard
                        items={itemsFor(activeClassroom)}
                        onCreate={publishClasswork}
                    />
                {:else}
                    <PeopleRoster people={activeClassroom.people} />
                {/if}
            {:else}
                <div
                    class="rounded-[12px] border border-dashed border-line bg-surface px-6 py-14 text-center"
                >
                    <p class="text-[13px] font-semibold text-[#4c5a52]">
                        Class not found
                    </p>
                    <p class="mt-1 text-[11px] text-[#86918b]">
                        This class link may be incorrect or the class may have
                        been removed.
                    </p>
                    <a
                        href="/class/"
                        class="mt-4 inline-flex rounded-full bg-brand-soft px-4 py-2 text-[11px] font-semibold text-brand-ink no-underline hover:bg-[#d9efdf]"
                    >
                        Back to home
                    </a>
                </div>
            {/if}

            <footer
                class="mt-9 border-t border-[#e1e5e3] pt-4 text-[10px] font-medium text-[#9aa39e] flex justify-between"
            >
                <p>NEOLEARN is licensed under the MIT license.</p>
                <p>
                    <a href="https://github.com/mr-chen-rui/NeoDev-2026">
                        github ➚
                    </a>
                </p>
            </footer>
        </div>
    </main>
</div>
