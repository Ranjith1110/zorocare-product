export type AccountRole = 'superadmin' | 'admin' | 'insurance' | 'corporate' | 'user';
export type Permissions = Record<string, boolean>;

export interface AccountProfile {
    id: number;
    email: string;
    name: string;
    role: string;
    permissions?: Permissions;
    logo_url?: string | null;
    organization?: string;
    type?: string;
}

export interface Session {
    accountRole: AccountRole;
    user: AccountProfile;
    expiresAt: number;
}
