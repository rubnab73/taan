"use client";

import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AppShell } from "@astryxdesign/core/AppShell";
import { Layout, LayoutContent, LayoutFooter } from "@astryxdesign/core/Layout";
import {
    SideNav,
    SideNavHeading,
    SideNavItem,
    SideNavSection,
} from "@astryxdesign/core/SideNav";
import { Text } from "@astryxdesign/core/Text";
import {
    Compass,
    Heart,
    Home,
    Library,
    LogIn,
    LogOut,
    Music2,
    Search,
    ShieldCheck,
    User,
} from "lucide-react";
import { GlobalPlayer } from "@/components/player/global-player";
import { useAuth } from "@/components/providers/auth-provider";

type TaanShellProps = {
    children: ReactNode;
};

function TaanSideNav() {
    const pathname = usePathname();
    const router = useRouter();
    const { user, profile, logout } = useAuth();

    const handleLogout = async () => {
        await logout();
        router.push("/login");
    };

    return (
        <SideNav
            collapsible
            header={
                <SideNavHeading
                    heading="Taan"
                    subheading="Your music, your space"
                    headingHref="/"
                    as={Link}
                    icon={<Music2 size={20} />}
                />
            }
            footer={
                <SideNavSection title="Account" isHeaderHidden>
                    <SideNavItem
                        label={
                            user ? profile?.displayName || user.name || "Profile" : "Profile"
                        }
                        href="/profile"
                        as={Link}
                        icon={<User size={18} />}
                        isSelected={pathname === "/profile"}
                    />
                    <SideNavItem
                        label="Admin"
                        href="/admin"
                        as={Link}
                        icon={<ShieldCheck size={18} />}
                        isSelected={pathname.startsWith("/admin")}
                    />
                    {user ? (
                        <SideNavItem
                            label="Sign out"
                            icon={<LogOut size={18} />}
                            onClick={handleLogout}
                        />
                    ) : (
                        <SideNavItem
                            label="Sign in"
                            href="/login"
                            as={Link}
                            icon={<LogIn size={18} />}
                            isSelected={pathname === "/login"}
                        />
                    )}
                </SideNavSection>
            }
        >
            <SideNavSection title="Discover">
                <SideNavItem
                    label="Home"
                    href="/"
                    as={Link}
                    icon={<Home size={18} />}
                    isSelected={pathname === "/"}
                />
                <SideNavItem
                    label="Search"
                    href="/search"
                    as={Link}
                    icon={<Search size={18} />}
                    isSelected={pathname.startsWith("/search")}
                />
                <SideNavItem
                    label="Explore"
                    href="/explore"
                    as={Link}
                    icon={<Compass size={18} />}
                    isSelected={pathname.startsWith("/explore")}
                />
            </SideNavSection>

            <SideNavSection title="Your Music">
                <SideNavItem
                    label="Library"
                    href="/library"
                    as={Link}
                    icon={<Library size={18} />}
                    isSelected={pathname.startsWith("/library")}
                />
                <SideNavItem
                    label="Liked Songs"
                    href="/liked"
                    as={Link}
                    icon={<Heart size={18} />}
                    isSelected={pathname.startsWith("/liked")}
                />
            </SideNavSection>
        </SideNav>
    );
}

export function TaanShell({ children }: TaanShellProps) {
    return (
        <AppShell
            sideNav={
                <Suspense fallback={<SideNav header={<SideNavHeading heading="Taan" icon={<Music2 size={20} />} />}>{null}</SideNav>}>
                    <TaanSideNav />
                </Suspense>
            }
            height="fill"
        >
            <Layout
                height="fill"
                content={
                    <LayoutContent isScrollable padding={6}>
                        <Suspense fallback={<Text color="secondary">Loading...</Text>}>
                            {children}
                        </Suspense>
                    </LayoutContent>
                }
                footer={
                    <LayoutFooter hasDivider padding={3}>
                        <GlobalPlayer />
                    </LayoutFooter>
                }
            />
        </AppShell>
    );
}