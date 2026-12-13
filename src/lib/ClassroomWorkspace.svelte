<script lang="ts">
    import { goto } from "$app/navigation";
    import { onMount } from "svelte";
    import LoginForm from "./LoginForm.svelte";
    import ClassroomCard from "./ClassroomCard.svelte";
    import ClassroomSidebar from "./ClassroomSidebar.svelte";
    import ClassroomStream from "./ClassroomStream.svelte";
    import ClassworkBoard from "./ClassworkBoard.svelte";
    import PeopleRoster from "./PeopleRoster.svelte";
    import {
        apiRequest,
        clearToken,
        getToken,
        saveToken,
        type ApiUser,
    } from "./backend-api";
    import {
        upcomingClasswork,
        type Classroom,
        type ClassworkItem,
    } from "./classroom";

    type Props = { classroomId?: string | null };
    let { classroomId = null }: Props = $props();
    type ViewTab = "stream" | "classwork" | "people";
    type SessionState = "loading" | "signedOut" | "ready" | "error";
    let classrooms = $state<Classroom[]>([]);
    let account = $state<ApiUser | null>(null);
    let sessionState = $state<SessionState>("loading");
    let apiError = $state("");
    let joinCode = $state("");
    let joinBusy = $state(false);
    let joinSuccess = $state("");
    let showClassCode = $state(false);
    let activeClassroomId = $derived(classroomId ?? "");
    $effect(() => {
        activeClassroomId;
        showClassCode = false;
    });
    let isHome = $derived(classroomId === null);
    let activeTab = $state<ViewTab>("stream");
    let today = $derived(new Date().toISOString().slice(0, 10));
    let activeClassroom = $derived(
        classrooms.find((classroom) => classroom.id === activeClassroomId) ??
            null,
    );
    let allUpcoming = $derived(upcomingClasswork(classrooms, today));
    let courseAverages = $derived(
        classrooms.map((classroom) => {
            const scores = classroom.classwork
                .map((item) => item.score)
                .filter(
                    (score): score is number =>
                        typeof score === "number" && Number.isFinite(score),
                );
            return {
                classroom,
                average: scores.length
                    ? scores.reduce((sum, score) => sum + score, 0) /
                      scores.length
                    : null,
                gradedCount: scores.length,
            };
        }),
    );
    let activeCourseAverage = $derived(
        courseAverages.find(
            (entry) => entry.classroom.id === activeClassroomId,
        ) ?? null,
    );
    let currentUpcoming = $derived(
        activeClassroom
            ? upcomingClasswork([activeClassroom], today).map((row) => row.item)
            : [],
    );

    const colors = [
        "var(--color-palette-39796c)",
        "var(--color-palette-547e9a)",
        "var(--color-palette-a27837)",
        "var(--color-palette-92739c)",
        "var(--color-palette-638d79)",
    ];

    type BackendCourse = {
        id: string;
        title: string;
        teacher_id: string;
        term_id: string | null;
        join_code?: string | null;
        students_can_post?: boolean;
        schedule: {
            subject?: string;
            section?: string;
            room?: string;
            color?: string;
        } | null;
    };
    type BackendLesson = {
        id: string;
        title: string;
        type: "material" | "assignment" | "quiz";
        topic: string | null;
        due_date: string | null;
        content_or_url: string | null;
        google_doc_url: string | null;
    };
    type BackendPerson = {
        id: string;
        name: string;
        email: string;
        role: "student" | "teacher";
    };
    type BackendAnnouncement = {
        id: string;
        author_id: string;
        body: string;
        created_at: string;
    };

    function dateOnly(value: string | null) {
        return value ? value.slice(0, 10) : null;
    }

    async function loadClassrooms() {
        const { courses } = await apiRequest<{ courses: BackendCourse[] }>(
            "/courses",
        );
        const loaded = await Promise.all(
            courses.map(async (course, index) => {
                const [{ lessons }, { people }, { announcements }] =
                    await Promise.all([
                        apiRequest<{ lessons: BackendLesson[] }>(
                            `/courses/${course.id}/lessons`,
                        ),
                        apiRequest<{ people: BackendPerson[] }>(
                            `/courses/${course.id}/people`,
                        ),
                        apiRequest<{ announcements: BackendAnnouncement[] }>(
                            `/courses/${course.id}/announcements`,
                        ),
                    ]);
                const classwork = await Promise.all(
                    lessons.map(async (lesson) => {
                        let score: number | null = null;
                        let submitted = false;
                        if (
                            account?.role === "student" &&
                            lesson.type !== "material"
                        ) {
                            const { submissions } = await apiRequest<{
                                submissions: Array<{
                                    score: string | number | null;
                                }>;
                            }>(`/lessons/${lesson.id}/submissions`);
                            submitted = submissions.length > 0;
                            const value = submissions[0]?.score;
                            score =
                                value === null || value === undefined
                                    ? null
                                    : Number(value);
                        }
                        return {
                            id: lesson.id,
                            title: lesson.title,
                            description: lesson.content_or_url ?? "",
                            googleDocUrl: lesson.google_doc_url,
                            dueDate: dateOnly(lesson.due_date),
                            topic:
                                lesson.topic ??
                                lesson.type[0].toUpperCase() +
                                    lesson.type.slice(1),
                            type: lesson.type,
                            score,
                            submitted,
                        } satisfies ClassworkItem;
                    }),
                );
                const color =
                    course.schedule?.color ?? colors[index % colors.length];
                return {
                    id: course.id,
                    name: course.title,
                    subject:
                        course.schedule?.subject ??
                        course.title.split(/\s+/)[0] ??
                        "Class",
                    section:
                        course.schedule?.section ?? course.term_id ?? "Class",
                    room: course.schedule?.room ?? "Room not set",
                    color,
                    teacherId: course.teacher_id,
                    joinCode: course.join_code ?? null,
                    studentsCanPost: course.students_can_post ?? true,
                    people: people.map((person, personIndex) => ({
                        ...person,
                        color:
                            person.role === "teacher"
                                ? color
                                : colors[personIndex % colors.length],
                    })),
                    posts: announcements.map((announcement) => ({
                        id: announcement.id,
                        authorId: announcement.author_id,
                        body: announcement.body,
                        createdAt: announcement.created_at,
                    })),
                    classwork,
                } satisfies Classroom;
            }),
        );
        classrooms = loaded;
    }

    async function restoreSession() {
        const token = getToken();
        if (!token) {
            sessionState = "signedOut";
            return;
        }
        try {
            const { user } = await apiRequest<{ user: ApiUser }>("/me");
            account = user;
            await loadClassrooms();
            apiError = "";
            sessionState = "ready";
        } catch (error) {
            apiError =
                error instanceof Error
                    ? error.message
                    : "Could not load classroom data.";
            sessionState = "error";
        }
    }

    onMount(() => {
        void restoreSession();
    });

    async function signIn(email: string, password: string) {
        const { user, token } = await apiRequest<{
            user: ApiUser;
            token: string;
        }>(
            "/auth/login",
            { method: "POST", body: JSON.stringify({ email, password }) },
            null,
        );
        saveToken(token);
        account = user;
        await loadClassrooms();
        apiError = "";
        sessionState = "ready";
    }

    async function reloadClassrooms() {
        apiError = "";
        try {
            await loadClassrooms();
            sessionState = "ready";
        } catch (error) {
            apiError =
                error instanceof Error
                    ? error.message
                    : "Could not load classroom data.";
            sessionState = "error";
        }
    }

    function signOut() {
        goto("/");

        clearToken();
        account = null;
        classrooms = [];
        sessionState = "signedOut";
    }

    function selectClassroom(id: string) {
        activeTab = "stream";
        void goto(`/class/${encodeURIComponent(id)}`);
    }

    async function createClass(name: string, color: string) {
        try {
            const { course } = await apiRequest<{ course: BackendCourse }>(
                "/courses",
                {
                    method: "POST",
                    body: JSON.stringify({
                        title: name,
                        termId: "Current term",
                        schedule: {
                            subject: name.split(/\s+/)[0] || "Class",
                            color,
                        },
                    }),
                },
            );
            await loadClassrooms();
            selectClassroom(course.id);
        } catch (error) {
            apiError =
                error instanceof Error
                    ? error.message
                    : "Could not create class.";
        }
    }

    async function joinClass(event: SubmitEvent) {
        event.preventDefault();
        apiError = "";
        joinSuccess = "";
        joinBusy = true;
        try {
            await apiRequest("/courses/join", {
                method: "POST",
                body: JSON.stringify({ joinCode: joinCode.trim() }),
            });
            joinCode = "";
            await loadClassrooms();
            joinSuccess = "You joined the class.";
        } catch (error) {
            apiError =
                error instanceof Error
                    ? error.message
                    : "Could not join this class.";
        } finally {
            joinBusy = false;
        }
    }

    async function toggleStudentPosting(enabled: boolean) {
        if (!activeClassroom) return;
        apiError = "";
        try {
            const { course } = await apiRequest<{
                course: BackendCourse;
            }>(`/courses/${activeClassroom.id}`, {
                method: "PATCH",
                body: JSON.stringify({ studentsCanPost: enabled }),
            });
            classrooms = classrooms.map((classroom) =>
                classroom.id === activeClassroom.id
                    ? {
                          ...classroom,
                          studentsCanPost: course.students_can_post ?? enabled,
                      }
                    : classroom,
            );
        } catch (error) {
            apiError =
                error instanceof Error
                    ? error.message
                    : "Could not update student posting.";
            throw error;
        }
    }

    async function postToClassroom(body: string) {
        if (!activeClassroom) return;
        apiError = "";
        try {
            const { announcement } = await apiRequest<{
                announcement: BackendAnnouncement;
            }>(`/courses/${activeClassroom.id}/announcements`, {
                method: "POST",
                body: JSON.stringify({ body }),
            });
            const post = {
                id: announcement.id,
                authorId: announcement.author_id,
                body: announcement.body,
                createdAt: announcement.created_at,
            };
            classrooms = classrooms.map((classroom) =>
                classroom.id === activeClassroom.id
                    ? { ...classroom, posts: [post, ...classroom.posts] }
                    : classroom,
            );
        } catch (error) {
            apiError =
                error instanceof Error
                    ? error.message
                    : "Could not post announcement.";
            throw error;
        }
    }

    async function publishClasswork(item: Omit<ClassworkItem, "id">) {
        if (!activeClassroom) return;
        try {
            await apiRequest(`/courses/${activeClassroom.id}/lessons`, {
                method: "POST",
                body: JSON.stringify({
                    title: item.title,
                    type: "assignment",
                    topic: item.topic,
                    dueDate: item.dueDate
                        ? `${item.dueDate}T23:59:00.000Z`
                        : null,
                    contentOrUrl: item.description,
                    googleDocUrl: item.googleDocUrl,
                }),
            });
            await reloadClassrooms();
        } catch (error) {
            apiError =
                error instanceof Error
                    ? error.message
                    : "Could not publish classwork.";
            throw error;
        }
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
    <title>NeoLearn - Classrooms</title>
    <meta
        name="description"
        content="A shared classroom space for class updates, materials, and assignments."
    />
</svelte:head>

{#if sessionState === "loading"}
    <main class="grid min-h-screen place-items-center bg-canvas">
        <p class="text-[13px] font-medium text-(--color-palette-718078)">
            Connecting to your classroom…
        </p>
    </main>
{:else if sessionState === "signedOut"}
    <LoginForm onLogin={signIn} />
{:else if sessionState === "error"}
    <main class="grid min-h-screen place-items-center bg-canvas px-4">
        <section
            class="w-full max-w-110 rounded-2xl border border-(--color-border) bg-white p-7 text-center shadow-sm"
        >
            <h1 class="display-font text-[21px] font-bold text-ink-strong">
                Could not load classroom data
            </h1>
            <p
                class="mt-2 text-[12px] leading-5 text-(--color-palette-718078)"
                role="alert"
            >
                {apiError}
            </p>
            <div class="mt-5 flex justify-center gap-2">
                <button
                    class="rounded-full bg-brand px-5 py-2.5 text-[11px] font-bold text-white"
                    onclick={reloadClassrooms}
                >
                    Try again
                </button>
                <button
                    class="rounded-full border border-(--color-border) px-5 py-2.5 text-[11px] font-semibold text-(--color-palette-56645d)"
                    onclick={signOut}
                >
                    Sign out
                </button>
            </div>
        </section>
    </main>
{:else}
    <div class="min-h-screen bg-canvas lg:flex">
        <ClassroomSidebar
            {classrooms}
            {activeClassroomId}
            {isHome}
            canCreate={account?.role === "teacher" || account?.role === "admin"}
            onCreate={createClass}
        />

        <main class="min-w-0 flex-1">
            <div
                class="mx-auto max-w-355 px-4 pb-10 pt-5 sm:px-7 sm:pt-7 xl:px-10"
            >
                <header
                    class="mb-7 flex min-h-10 items-center justify-between gap-4 border-b border-(--color-border) pb-4"
                >
                    <div
                        class="flex items-center gap-2 text-[11px] font-medium text-ink-muted"
                    >
                        <span>Classes</span><span class="text-ink-muted">
                            /
                        </span>
                        <span class="font-semibold text-ink">
                            {isHome ? "Home" : activeClassroom?.name}
                        </span>
                    </div>
                    <div
                        class="flex items-center gap-2 text-[11px] font-medium text-ink-muted"
                    >
                        <span class="hidden sm:inline">
                            {account?.name} · {account?.role}
                        </span>
                        <span
                            class="grid h-8 w-8 place-items-center rounded-full bg-brand-soft text-[10px] font-bold text-brand-ink"
                            aria-label="Classroom account"
                        >
                            {account?.name
                                .split(/\s+/)
                                .map((part) => part[0])
                                .slice(0, 2)
                                .join("")}
                        </span>
                        <button
                            class="ml-1 rounded-full px-3 py-1.5 text-[10px] font-semibold text-(--color-palette-56645d) hover:bg-(--color-palette-edf1ee)"
                            onclick={signOut}
                        >
                            Sign out
                        </button>
                    </div>
                </header>

                {#if apiError}
                    <div
                        class="mb-5 flex items-center justify-between gap-3 rounded-[10px] border border-(--color-palette-f0c5ba) bg-(--color-palette-fff1ed) px-4 py-3 text-[12px] text-(--color-palette-a94834)"
                        role="alert"
                    >
                        <span>{apiError}</span>
                        <button
                            class="shrink-0 font-bold underline"
                            onclick={() => (apiError = "")}
                        >
                            Dismiss
                        </button>
                    </div>
                {/if}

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
                            {classrooms.length} enrolled {classrooms.length ===
                            1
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
                            {#if account?.role === "student"}
                                <form
                                    class="mb-4 flex flex-wrap items-end gap-2 rounded-xl border border-(--color-border) bg-surface p-4"
                                    onsubmit={joinClass}
                                >
                                    <label
                                        class="min-w-45 flex-1 text-[11px] font-semibold text-ink"
                                    >
                                        Join a class with a code
                                        <input
                                            bind:value={joinCode}
                                            maxlength="100"
                                            required
                                            autocomplete="off"
                                            placeholder="Enter class code"
                                            class="mt-1.5 block w-full rounded-md border border-(--color-border) bg-white px-3 py-2.5 font-mono text-[13px] uppercase outline-none focus:border-brand"
                                        />
                                    </label>
                                    <button type="submit" disabled={joinBusy}>
                                        {joinBusy ? "Joining…" : "Join class"}
                                    </button>
                                    {#if joinSuccess}
                                        <p
                                            class="basis-full text-[11px] text-(--color-palette-39796c)"
                                            role="status"
                                        >
                                            {joinSuccess}
                                        </p>
                                    {/if}
                                </form>
                            {/if}
                            <div
                                class="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3"
                            >
                                {#each classrooms as classroom (classroom.id)}
                                    {@const nextItem =
                                        allUpcoming.find(
                                            (row) =>
                                                row.classroom.id ===
                                                classroom.id,
                                        )?.item ?? null}
                                    {@const courseAverage = courseAverages.find(
                                        (entry) =>
                                            entry.classroom.id === classroom.id,
                                    )}
                                    <ClassroomCard
                                        {classroom}
                                        {nextItem}
                                        average={courseAverage?.average ?? null}
                                        gradedCount={courseAverage?.gradedCount ??
                                            0}
                                    />
                                {/each}
                            </div>
                            {#if classrooms.length === 0}
                                <div
                                    class="rounded-xl border border-dashed border-(--color-border) bg-surface px-6 py-14 text-center"
                                >
                                    <p
                                        class="text-[13px] font-semibold text-ink"
                                    >
                                        No classes yet
                                    </p>
                                    <p
                                        class="mt-1 text-[11px] text-(--color-palette-86918b)"
                                    >
                                        {account?.role === "student"
                                            ? "Enter a class code above to join your first class."
                                            : "Create a class from the sidebar to get started."}
                                    </p>
                                </div>
                            {/if}
                        </section>

                        <aside class="space-y-4">
                            <section
                                class="rounded-xl border border-(--color-border) bg-white p-4 shadow-[0_1px_2px_rgba(27,39,33,0.05)]"
                                aria-labelledby="home-average-heading"
                            >
                                <div
                                    class="flex items-start justify-between gap-3 border-b border-(--color-border) pb-3"
                                >
                                    <div>
                                        <h2
                                            id="home-average-heading"
                                            class="text-[13px] font-semibold text-ink"
                                        >
                                            Course averages
                                        </h2>
                                        <p
                                            class="mt-1 text-[10px] text-ink-muted"
                                        >
                                            Calculated per course
                                        </p>
                                    </div>
                                </div>
                                {#if courseAverages.some((entry) => entry.gradedCount > 0)}
                                    <div class="mt-1 divide-y divide-line-soft">
                                        {#each courseAverages.filter((entry) => entry.gradedCount > 0) as entry (entry.classroom.id)}
                                            <button
                                                class="flex w-full items-center justify-between gap-3 py-2.5 text-left hover:bg-(--color-palette-fafbfa)"
                                                onclick={() =>
                                                    selectClassroom(
                                                        entry.classroom.id,
                                                    )}
                                            >
                                                <span class="min-w-0">
                                                    <span
                                                        class="block truncate text-[11px] font-semibold text-(--color-palette-4a5750)"
                                                    >
                                                        {entry.classroom.name}
                                                    </span>
                                                    <span
                                                        class="mt-0.5 block text-[10px] text-(--color-palette-89938d)"
                                                    >
                                                        {entry.gradedCount} graded
                                                        {entry.gradedCount === 1
                                                            ? "item"
                                                            : "items"}
                                                    </span>
                                                </span>
                                                <span
                                                    class="shrink-0 text-[12px] font-bold text-brand"
                                                >
                                                    {entry.average?.toFixed(1)}%
                                                </span>
                                            </button>
                                        {/each}
                                    </div>
                                {:else}
                                    <p
                                        class="py-3 text-[11px] leading-5 text-ink-muted"
                                    >
                                        Grades will appear here once your work
                                        is graded.
                                    </p>
                                {/if}
                            </section>
                            <section
                                class="rounded-xl border border-(--color-border) bg-surface p-4 shadow-[0_1px_2px_rgba(27,39,33,0.05)]"
                                aria-labelledby="home-upcoming-heading"
                            >
                                <div
                                    class="flex items-center justify-between gap-2 border-b border-(--color-border) pb-3"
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
                                                class="assignments"
                                                onclick={() =>
                                                    selectClassroom(
                                                        row.classroom.id,
                                                    )}
                                            >
                                                <span
                                                    class="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                                                    style={`background:${row.classroom.color}`}
                                                ></span>
                                                <span class="min-w-0 flex-1">
                                                    <span
                                                        class="block truncate text-[11px] font-semibold text-(--color-palette-4a5750)"
                                                    >
                                                        {row.item.title}
                                                    </span>
                                                    <span
                                                        class="mt-1 block truncate text-[10px] text-(--color-palette-89938d)"
                                                    >
                                                        {row.classroom.name}
                                                    </span>
                                                </span>
                                                <span
                                                    class="shrink-0 text-[10px] font-medium text-(--color-palette-6c7972)"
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
                                        class="py-5 text-[11px] leading-5 text-ink-muted"
                                    >
                                        Nothing due soon. Your classes are all
                                        caught up.
                                    </p>
                                {/if}
                            </section>
                        </aside>
                    </div>
                {:else if activeClassroom}
                    <section
                        class="relative mb-5 min-h-47.5 overflow-hidden rounded-xl px-5 py-5 text-white sm:px-8 sm:py-7"
                        style={`background-color:${activeClassroom.color}`}
                    >
                        <div
                            class="absolute inset-0 opacity-[0.11]"
                            style="background-image:repeating-linear-gradient(135deg, transparent 0 18px, var(--color-surface) 18px 19px, transparent 19px 37px)"
                        ></div>
                        <div
                            class="relative flex min-h-36.25 flex-col justify-between"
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
                                <div
                                    class="text-[11px] font-medium text-white/85"
                                >
                                    {activeClassroom.room}
                                </div>
                                <div class="flex items-end gap-4">
                                    {#if activeCourseAverage?.average !== null && activeCourseAverage?.average !== undefined}
                                        <div
                                            class="rounded-md bg-black/10 px-3 py-1.5 text-right"
                                        >
                                            <span
                                                class="block text-[9px] font-bold uppercase tracking-[0.12em] text-white/75"
                                            >
                                                Course average
                                            </span>
                                            <span
                                                class="font-mono text-[14px] font-bold text-white"
                                            >
                                                {activeCourseAverage.average.toFixed(
                                                    1,
                                                )}%
                                            </span>
                                        </div>
                                    {/if}
                                    {#if activeClassroom.joinCode && account?.role !== "student"}
                                        <button
                                            type="button"
                                            class="rounded-md bg-black/10 px-3 py-1.5 text-left transition hover:bg-black/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                                            aria-label={showClassCode
                                                ? "Hide class code"
                                                : "Show class code"}
                                            aria-pressed={showClassCode}
                                            aria-controls={`class-code-${activeClassroom.id}`}
                                            onclick={() =>
                                                (showClassCode =
                                                    !showClassCode)}
                                        >
                                            <span
                                                class="text-[9px] font-bold uppercase tracking-[0.12em] text-white/75"
                                            >
                                                Class code · {showClassCode
                                                    ? "Hide"
                                                    : "Show"}
                                            </span>
                                            <span
                                                id={`class-code-${activeClassroom.id}`}
                                                class="font-mono text-[14px] font-bold tracking-widest text-white"
                                            >
                                                {showClassCode
                                                    ? activeClassroom.joinCode
                                                    : ""}
                                            </span>
                                        </button>
                                    {/if}
                                    <div
                                        class="hidden text-right text-[11px] font-medium text-white/85 sm:block"
                                    >
                                        {activeClassroom.people.length} people
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>

                    <nav
                        class="thin-scrollbar mb-6 flex gap-1 overflow-x-auto border-b border-(--color-border)"
                        aria-label="Classroom sections"
                    >
                        {#each [{ id: "stream", label: "Stream" }, { id: "classwork", label: "Classwork" }, { id: "people", label: "People" }] as tab (tab.id)}
                            <button
                                class={`classroom-tab relative shrink-0 px-4 py-3 text-[12px] font-semibold transition-colors ${activeTab === tab.id ? "text-brand" : "text-(--color-palette-77837c) hover:text-(--color-palette-45534b)"}`}
                                aria-current={activeTab === tab.id
                                    ? "page"
                                    : undefined}
                                onclick={() => (activeTab = tab.id as ViewTab)}
                            >
                                {tab.label}
                                {#if activeTab === tab.id}<span
                                        class="absolute inset-x-2 bottom-0 h-0.75 rounded-t-full bg-(--color-palette-347b69)"
                                    ></span>{/if}
                            </button>
                        {/each}
                    </nav>

                    {#if activeTab === "stream"}
                        <ClassroomStream
                            classroom={activeClassroom}
                            upcoming={currentUpcoming}
                            onPost={postToClassroom}
                            onToggleStudentPosting={toggleStudentPosting}
                            onViewClasswork={() => (activeTab = "classwork")}
                            canManagePosting={account?.role === "teacher" ||
                                account?.role === "admin"}
                            accountRole={account?.role ?? "student"}
                        />
                    {:else if activeTab === "classwork"}
                        <ClassworkBoard
                            items={itemsFor(activeClassroom)}
                            canCreate={account?.role === "teacher" ||
                                account?.role === "admin"}
                            onCreate={publishClasswork}
                        />
                    {:else}
                        <PeopleRoster
                            people={activeClassroom.people}
                            joinCode={account?.role === "student"
                                ? null
                                : activeClassroom.joinCode}
                            {showClassCode}
                        />
                    {/if}
                {:else}
                    <div
                        class="rounded-xl border border-dashed border-(--color-border) bg-surface px-6 py-14 text-center"
                    >
                        <p
                            class="text-[13px] font-semibold text-(--color-palette-4c5a52)"
                        >
                            Class not found
                        </p>
                        <p
                            class="mt-1 text-[11px] text-(--color-palette-86918b)"
                        >
                            This class link may be incorrect or the class may
                            have been removed.
                        </p>
                        <a
                            href="/class/"
                            class="mt-4 inline-flex rounded-full bg-brand-soft px-4 py-2 text-[11px] font-semibold text-brand-ink no-underline hover:bg-(--color-palette-d9efdf)"
                        >
                            Back to home
                        </a>
                    </div>
                {/if}

                <footer
                    class="mt-9 border-t border-(--color-border) pt-4 text-[10px] font-medium text-(--color-palette-9aa39e) flex justify-between"
                >
                    NEOLEARN classroom workspace
                </footer>
            </div>
        </main>
    </div>
{/if}

<!--flex w-full items-start gap-3 py-3 text-left transition hover:bg-(--color-palette-fafbfa)-->
<style scoped>
    button:not(.assignments):not(.classroom-tab) {
        border-radius: 5px;
        color: white;
        background-color: var(--color-brand);
        padding: 1rem;
        transition: background-color 200ms;
    }
    button:not(.assignments):not(.classroom-tab):hover {
        background-color: var(--color-brand-hover);
    }
    .assignments {
        all: revert;
        display: flex;
        width: 100%;
        align-items: flex-start;
        gap: 0.75rem;
        justify-content: start;
        text-align: left;
        padding: 0.75rem 0;
        background-color: transparent;
        border: none;
        transition: background-color 200ms;
    }
    .assignments:hover {
        background-color: #fcfdfc;
    }
</style>
