"use client";

import { useState } from "react";
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { Music2 } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { loginSchema, type LoginInput } from "@/lib/validations/auth";
import { getAuthErrorMessage } from "@/services/auth-services";

export default function LoginPage() {
    const router = useRouter();
    const { login } = useAuth();
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const {
        control,
        handleSubmit,
        formState: { isSubmitting },
    } = useForm<LoginInput>({
        resolver: zodResolver(loginSchema),
        defaultValues: { email: "", password: "" },
    });

    const onSubmit = async (values: LoginInput) => {
        setErrorMessage(null);
        try {
            await login(values);
            router.push("/");
        } catch (error) {
            setErrorMessage(getAuthErrorMessage(error));
        }
    };

    return (
        <Card width="100%" maxWidth={420} padding={8}>
            <VStack gap={6} width="100%">
                <VStack gap={2} hAlign="center">
                    <HStack gap={2} vAlign="center">
                        <Music2 size={24} />
                        <Heading level={2}>Taan</Heading>
                    </HStack>
                    <Text color="secondary">Sign in to your music space</Text>
                </VStack>

                {errorMessage && (
                    <Banner status="error" title="Sign in failed" description={errorMessage} />
                )}

                <form onSubmit={handleSubmit(onSubmit)} noValidate>
                    <VStack gap={4} width="100%">
                        <Controller
                            name="email"
                            control={control}
                            render={({ field, fieldState }) => (
                                <TextInput
                                    label="Email"
                                    type="email"
                                    placeholder="you@example.com"
                                    autoComplete="email"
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

                        <Controller
                            name="password"
                            control={control}
                            render={({ field, fieldState }) => (
                                <TextInput
                                    label="Password"
                                    type="password"
                                    placeholder="Enter your password"
                                    autoComplete="current-password"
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

                        <Button
                            type="submit"
                            label="Sign in"
                            variant="primary"
                            width="100%"
                            isLoading={isSubmitting}
                        />
                    </VStack>
                </form>

                <HStack gap={1} hAlign="center">
                    <Text color="secondary" size="sm">
                        Don&apos;t have an account?
                    </Text>
                    <Link as={NextLink} href="/register" color="accent" size="sm">
                        Create one
                    </Link>
                </HStack>
            </VStack>
        </Card>
    );
}