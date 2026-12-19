import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral";

export const taanTheme = defineTheme({
    name: "taan",
    extends: neutralTheme,
    tokens: {
        // Taan brand colors (dark-first palette from taan.md)
        "--color-background-body": ["#F5F5F5", "#121212"],
        "--color-background-surface": ["#FFFFFF", "#181818"],
        "--color-background-card": ["#FFFFFF", "#181818"],
        "--color-background-popover": ["#FFFFFF", "#242424"],
        "--color-background-muted": ["rgba(0, 0, 0, 0.06)", "#242424"],

        "--color-accent": ["#169C46", "#1ED760"],
        "--color-accent-muted": ["rgba(22, 156, 70, 0.14)", "rgba(30, 215, 96, 0.18)"],
        "--color-on-accent": ["#FFFFFF", "#000000"],

        "--color-text-primary": ["#121212", "#FFFFFF"],
        "--color-text-secondary": ["#535353", "#B3B3B3"],
        "--color-text-disabled": ["#8E8E8E", "#777777"],
        "--color-text-accent": ["#169C46", "#1ED760"],

        "--color-icon-primary": ["#121212", "#FFFFFF"],
        "--color-icon-secondary": ["#535353", "#B3B3B3"],
        "--color-icon-disabled": ["#8E8E8E", "#777777"],
        "--color-icon-accent": ["#169C46", "#1ED760"],

        "--color-border": ["rgba(0, 0, 0, 0.1)", "#282828"],
        "--color-border-emphasized": ["rgba(0, 0, 0, 0.2)", "#3E3E3E"],
        "--color-overlay-hover": ["rgba(0, 0, 0, 0.05)", "rgba(255, 255, 255, 0.08)"],
        "--color-overlay-pressed": ["rgba(0, 0, 0, 0.1)", "rgba(255, 255, 255, 0.14)"],
    },
});