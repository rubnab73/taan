"use client";

import { useState, type ReactNode } from "react";
import NextLink from "next/link";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LinkProvider } from "@astryxdesign/core/Link";
import { Theme } from "@astryxdesign/core/theme";
import { AudioEngine } from "@/components/player/audio-engine";
import { AuthProvider } from "@/components/providers/auth-provider";
import { taanTheme } from "@/themes/taan/taan";

type AppProvidersProps = {
    children: ReactNode;
};

export function AppProviders({ children }: AppProvidersProps) {
    const [queryClient] = useState(
        () =>
            new QueryClient({
                defaultOptions: {
                    queries: {
                        staleTime: 60 * 1000,
                        refetchOnWindowFocus: false,
                    },
                },
            })
    );

    return (
        <QueryClientProvider client={queryClient}>
            <Theme theme={taanTheme} mode="dark">
                <LinkProvider component={NextLink}>
                    <AuthProvider>
                        {children}
                        <AudioEngine />
                    </AuthProvider>
                </LinkProvider>
            </Theme>
        </QueryClientProvider>
    );
}