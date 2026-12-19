import type { ReactNode } from "react";
import { TaanShell } from "@/components/layout/taan-shell";

export default function MainLayout({ children }: { children: ReactNode }) {
    return <TaanShell>{children}</TaanShell>;
}