import { createContext } from 'react';
import type { AccountRole, Session } from '../types/auth';

export interface AuthContextValue {
    session: Session | null;
    checking: boolean;
    sessionError: string | null;
    login: (role: AccountRole, email: string, password: string) => Promise<Session>;
    logout: () => void;
    refresh: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
