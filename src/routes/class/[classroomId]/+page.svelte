<script lang="ts">
    import ClassroomWorkspace from "../../../lib/ClassroomWorkspace.svelte";
    import type { PageProps } from "./$types";

    let { data }: PageProps = $props();
</script>

<ClassroomWorkspace classroomId={data.classroomId} />
