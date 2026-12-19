"use client";

import { AuthProvider } from "@/components/providers/auth-provider";
import { useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Theme } from "@astryxdesign/core/theme";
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
                <AuthProvider>{children}</AuthProvider>
            </Theme>
        </QueryClientProvider>
    );
}