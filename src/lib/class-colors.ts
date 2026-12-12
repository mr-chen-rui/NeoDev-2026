export const CLASS_COLOR_OPTIONS = [
    { name: "Forest", value: "#39796c" },
    { name: "Slate blue", value: "#547e9a" },
    { name: "Ochre", value: "#a27837" },
    { name: "Plum", value: "#92739c" },
    { name: "Sage", value: "#638d79" },
] as const;

const CSS_VAR_TO_HEX: Record<string, string> = {
    "var(--color-palette-39796c)": "#39796c",
    "var(--color-palette-547e9a)": "#547e9a",
    "var(--color-palette-a27837)": "#a27837",
    "var(--color-palette-92739c)": "#92739c",
    "var(--color-palette-638d79)": "#638d79",
};

export function normalizeClassColor(value: string): string | null {
    const normalized = value.trim().toLowerCase();
    if (CSS_VAR_TO_HEX[normalized]) return CSS_VAR_TO_HEX[normalized];

    const short = /^#([0-9a-f]{3})$/i.exec(normalized);
    if (short) {
        return `#${short[1].split("").map((char) => char + char).join("")}`;
    }

    return /^#[0-9a-f]{6}$/i.test(normalized) ? normalized : null;
}
