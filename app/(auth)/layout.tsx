import type { ReactNode } from "react";
import { AppShell } from "@astryxdesign/core/AppShell";
import { VStack } from "@astryxdesign/core/VStack";

export default function AuthLayout({ children }: { children: ReactNode }) {
    return (
        <AppShell height="fill">
            <VStack
                gap={6}
                padding={6}
                hAlign="center"
                vAlign="center"
                minHeight="100dvh"
                width="100%"
            >
                {children}
            </VStack>
        </AppShell>
    );
}