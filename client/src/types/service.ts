import type { ReactNode } from 'react';

export interface ServiceData {
    name: string;
    desc: string;
    bg: string;
    color: string;
    icon: ReactNode;
    status: string;
}
