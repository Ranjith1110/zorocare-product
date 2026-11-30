import { useContext } from 'react';
import { AuthContext } from '../context/authContext';

export function useAuth() {
    const auth = useContext(AuthContext);
    if (!auth) throw new Error('Authentication context is unavailable.');
    return auth;
}
