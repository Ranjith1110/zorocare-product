export type AccountRole = 'superadmin' | 'admin' | 'insurance' | 'corporate' | 'user';
export type Permissions = Record<string, boolean>;

export interface AccountProfile {
    id: number;
    name: string;
    email: string;
    role: string;
    permissions?: Permissions;
    logo_url?: string | null;
    spoc_name?: string;
    phone?: string;
    type?: string;
    organization?: string;
}

export interface Session {
    accountRole: AccountRole;
    user: AccountProfile;
    expiresAt: number;
}
