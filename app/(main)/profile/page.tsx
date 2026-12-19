"use client";

import { useEffect, useState } from "react";
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { useAuth } from "@/components/providers/auth-provider";
import { profileSchema, type ProfileInput } from "@/lib/validations/auth";
import { getAuthErrorMessage } from "@/services/auth-services";

export default function ProfilePage() {
    const router = useRouter();
    const { user, profile, isLoading, updateDisplayName, logout } = useAuth();
    const [statusMessage, setStatusMessage] = useState<{
        type: "success" | "error";
        text: string;
    } | null>(null);

    const {
        control,
        handleSubmit,
        reset,
        formState: { isSubmitting },
    } = useForm<ProfileInput>({
        resolver: zodResolver(profileSchema),
        defaultValues: { displayName: "" },
    });

    useEffect(() => {
        if (profile?.displayName) {
            reset({ displayName: profile.displayName });
        }
    }, [profile?.displayName, reset]);

    const onSubmit = async (values: ProfileInput) => {
        setStatusMessage(null);
        try {
            await updateDisplayName(values.displayName);
            setStatusMessage({ type: "success", text: "Profile updated." });
        } catch (error) {
            setStatusMessage({ type: "error", text: getAuthErrorMessage(error) });
        }
    };

    const handleLogout = async () => {
        await logout();
        router.push("/login");
    };

    if (isLoading) {
        return (
            <VStack gap={4} maxWidth={640}>
                <Heading level={1}>Profile</Heading>
                <Text color="secondary">Loading your account...</Text>
            </VStack>
        );
    }

    if (!user) {
        return (
            <VStack gap={6} maxWidth={640}>
                <Heading level={1}>Profile</Heading>
                <Card padding={6}>
                    <VStack gap={4}>
                        <Heading level={3}>Sign in to view your profile</Heading>
                        <Text color="secondary">
                            Create an account to save your favorite tracks and build personal
                            playlists.
                        </Text>
                        <HStack gap={3}>
                            <Button as={NextLink} href="/login" label="Sign in" variant="primary" />
                            <Button
                                as={NextLink}
                                href="/register"
                                label="Create account"
                                variant="secondary"
                            />
                        </HStack>
                    </VStack>
                </Card>
            </VStack>
        );
    }

    return (
        <VStack gap={6} maxWidth={640}>
            <Heading level={1}>Profile</Heading>

            <Card padding={6}>
                <VStack gap={6} width="100%">
                    <HStack gap={4} vAlign="center">
                        <Avatar
                            name={profile?.displayName || user.name || user.email}
                            size="lg"
                            shape="circle"
                        />
                        <VStack gap={1}>
                            <Heading level={3}>
                                {profile?.displayName || user.name || "Listener"}
                            </Heading>
                            <Text color="secondary">{user.email}</Text>
                        </VStack>
                    </HStack>

                    {statusMessage && (
                        <Banner
                            status={statusMessage.type}
                            title={
                                statusMessage.type === "success"
                                    ? "Saved"
                                    : "Could not update profile"
                            }
                            description={statusMessage.text}
                        />
                    )}

                    <form onSubmit={handleSubmit(onSubmit)} noValidate>
                        <VStack gap={4} width="100%">
                            <Controller
                                name="displayName"
                                control={control}
                                render={({ field, fieldState }) => (
                                    <TextInput
                                        label="Display name"
                                        type="text"
                                        isRequired
                                        value={field.value}
                                        onChange={field.onChange}
                                        status={
                                            fieldState.error
                                                ? { type: "error", message: fieldState.error.message }
                                                : undefined
                                        }
                                    />
                                )}
                            />

                            <HStack gap={3}>
                                <Button
                                    type="submit"
                                    label="Save changes"
                                    variant="primary"
                                    isLoading={isSubmitting}
                                />
                                <Button
                                    type="button"
                                    label="Sign out"
                                    variant="secondary"
                                    onClick={handleLogout}
                                />
                            </HStack>
                        </VStack>
                    </form>
                </VStack>
            </Card>
        </VStack>
    );
}