import type { PageLoad } from "./$types";

export const load: PageLoad = ({ params }) => ({
    classroomId: params.classroomId,
});