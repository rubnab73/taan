"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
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
    Music2,
    Search,
    ShieldCheck,
    User,
} from "lucide-react";

type TaanShellProps = {
    children: ReactNode;
};

export function TaanShell({ children }: TaanShellProps) {
    const pathname = usePathname();

    const sideNav = (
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
                        label="Profile"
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
                    <SideNavItem
                        label="Sign in"
                        href="/login"
                        as={Link}
                        icon={<LogIn size={18} />}
                        isSelected={pathname === "/login"}
                    />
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

    return (
        <AppShell sideNav={sideNav} height="fill">
            <Layout
                height="fill"
                content={
                    <LayoutContent isScrollable padding={6}>
                        {children}
                    </LayoutContent>
                }
                footer={
                    <LayoutFooter hasDivider padding={3}>
                        <Text color="secondary">
                            Player bar mounts here in Step 8.
                        </Text>
                    </LayoutFooter>
                }
            />
        </AppShell>
    );
}