import { useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { ApiError, authFailureEvent, clearLegacyAuth, getToken, setToken } from '../lib/api';
import { getSession, signIn } from '../services/authService';
import type { AccountRole, Session } from '../types/auth';
import { AuthContext } from './authContext';

export function AuthProvider({ children }: { children: ReactNode }) {
    const [session, setSession] = useState<Session | null>(null);
    const [checking, setChecking] = useState(() => Boolean(getToken()));
    const [sessionError, setSessionError] = useState<string | null>(null);

    const logout = useCallback(() => {
        setToken(null);
        clearLegacyAuth();
        setSession(null);
        setSessionError(null);
        setChecking(false);
    }, []);

    const validate = useCallback(async (signal?: AbortSignal) => {
        const token = getToken();
        if (!token) return;
        try {
            const result = await getSession(signal);
            if (getToken() !== token || signal?.aborted) return;
            setSession(result);
            setSessionError(null);
        } catch (error) {
            if (signal?.aborted || getToken() !== token) return;
            if (error instanceof ApiError && [401, 403].includes(error.status)) {
                logout();
            } else {
                setSession(null);
                setSessionError('Unable to verify your session. Please try again.');
            }
        } finally {
            if (!signal?.aborted && getToken() === token) setChecking(false);
        }
    }, [logout]);

    const refresh = useCallback(() => { void validate(); }, [validate]);

    useEffect(() => {
        clearLegacyAuth();
        const controller = new AbortController();
        queueMicrotask(() => {
            if (!controller.signal.aborted) void validate(controller.signal);
        });

        const onFailure = (event: Event) => {
            const { token, status } = (event as CustomEvent<{ token: string; status: number }>).detail;
            if (getToken() !== token) return;
            if (status === 401) logout();
            else refresh();
        };
        window.addEventListener(authFailureEvent, onFailure);
        window.addEventListener('focus', refresh);
        return () => {
            controller.abort();
            window.removeEventListener(authFailureEvent, onFailure);
            window.removeEventListener('focus', refresh);
        };
    }, [logout, refresh, validate]);

    useEffect(() => {
        if (!session) return;
        const expiresIn = Math.max(0, session.expiresAt * 1000 - Date.now());
        const timer = window.setTimeout(logout, expiresIn);
        return () => window.clearTimeout(timer);
    }, [logout, session]);

    const login = async (role: AccountRole, email: string, password: string) => {
        const { token, ...verified } = await signIn(role, email, password);
        if (!token || verified.accountRole !== role) throw new Error('The server returned an invalid session.');
        setToken(token);
        setSession(verified);
        setSessionError(null);
        setChecking(false);
        return verified;
    };

    return <AuthContext.Provider value={{ session, checking, sessionError, login, logout, refresh }}>
        {children}
    </AuthContext.Provider>;
}
