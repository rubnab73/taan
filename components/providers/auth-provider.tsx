"use client";

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState,
    type ReactNode,
} from "react";
import type { LoginInput, RegisterInput } from "@/lib/validations/auth";
import {
    getCurrentUser,
    getOrCreateProfile,
    loginUser,
    logoutUser,
    registerUser,
    updateDisplayName as updateDisplayNameRequest,
    type AuthUser,
} from "@/services/auth-services";
import type { Profile } from "@/types/database";

type AuthContextValue = {
    user: AuthUser | null;
    profile: Profile | null;
    isLoading: boolean;
    login: (input: LoginInput) => Promise<void>;
    register: (input: RegisterInput) => Promise<void>;
    logout: () => Promise<void>;
    refreshAuth: () => Promise<void>;
    updateDisplayName: (displayName: string) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<AuthUser | null>(null);
    const [profile, setProfile] = useState<Profile | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    const refreshAuth = useCallback(async () => {
        setIsLoading(true);
        try {
            const current = await getCurrentUser();
            if (!current) {
                setUser(null);
                setProfile(null);
                return;
            }
            const userProfile = await getOrCreateProfile(current);
            setUser(current);
            setProfile(userProfile);
        } catch {
            setUser(null);
            setProfile(null);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        let cancelled = false;

        async function loadSession() {
            try {
                const current = await getCurrentUser();
                if (cancelled) return;
                if (!current) {
                    setUser(null);
                    setProfile(null);
                    return;
                }
                const userProfile = await getOrCreateProfile(current);
                if (cancelled) return;
                setUser(current);
                setProfile(userProfile);
            } catch {
                if (cancelled) return;
                setUser(null);
                setProfile(null);
            } finally {
                if (!cancelled) {
                    setIsLoading(false);
                }
            }
        }

        void loadSession();
        return () => {
            cancelled = true;
        };
    }, []);

    const login = useCallback(async (input: LoginInput) => {
        const result = await loginUser(input);
        setUser(result.user);
        setProfile(result.profile);
    }, []);

    const register = useCallback(async (input: RegisterInput) => {
        const result = await registerUser(input);
        setUser(result.user);
        setProfile(result.profile);
    }, []);

    const logout = useCallback(async () => {
        await logoutUser();
        setUser(null);
        setProfile(null);
    }, []);

    const updateDisplayName = useCallback(
        async (displayName: string) => {
            if (!profile) return;
            const updated = await updateDisplayNameRequest(profile.$id, displayName);
            setProfile(updated);
            setUser((prev) => (prev ? { ...prev, name: displayName } : prev));
        },
        [profile]
    );

    return (
        <AuthContext.Provider
            value={{
                user,
                profile,
                isLoading,
                login,
                register,
                logout,
                refreshAuth,
                updateDisplayName,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) {
        throw new Error("useAuth must be used inside <AuthProvider>.");
    }
    return ctx;
}