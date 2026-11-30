import type { ReactNode } from 'react';
import PortalLayout from './PortalLayout';

export default function SuperAdminLayout({ children }: { children?: ReactNode }) {
    return <PortalLayout role="superadmin">{children}</PortalLayout>;
}
