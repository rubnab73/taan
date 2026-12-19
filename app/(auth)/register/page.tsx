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
import { registerSchema, type RegisterInput } from "@/lib/validations/auth";
import { getAuthErrorMessage } from "@/services/auth-services";

export default function RegisterPage() {
    const router = useRouter();
    const { register } = useAuth();
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const {
        control,
        handleSubmit,
        formState: { isSubmitting },
    } = useForm<RegisterInput>({
        resolver: zodResolver(registerSchema),
        defaultValues: { displayName: "", email: "", password: "" },
    });

    const onSubmit = async (values: RegisterInput) => {
        setErrorMessage(null);
        try {
            await register(values);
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
                    <Text color="secondary">Create your free account</Text>
                </VStack>

                {errorMessage && (
                    <Banner
                        status="error"
                        title="Registration failed"
                        description={errorMessage}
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
                                    placeholder="How should we greet you?"
                                    autoComplete="name"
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
                                    placeholder="At least 8 characters"
                                    autoComplete="new-password"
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
                            label="Create account"
                            variant="primary"
                            width="100%"
                            isLoading={isSubmitting}
                        />
                    </VStack>
                </form>

                <HStack gap={1} hAlign="center">
                    <Text color="secondary" size="sm">
                        Already have an account?
                    </Text>
                    <Link as={NextLink} href="/login" color="accent" size="sm">
                        Sign in
                    </Link>
                </HStack>
            </VStack>
        </Card>
    );
}