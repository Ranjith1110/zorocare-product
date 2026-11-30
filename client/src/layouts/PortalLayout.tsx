import type { ReactNode } from 'react';
import { Outlet } from 'react-router-dom';
import PortalNavigation from '../components/common/PortalNavigation';
import type { AccountRole } from '../types/auth';

export default function PortalLayout({ role, children }: { role: AccountRole; children?: ReactNode }) {
    return (
        <div className="app-scope workspace">
            <PortalNavigation role={role} />
            <main className="workspace-content" id="workspace-content" tabIndex={-1}>
                {children ?? <Outlet />}
            </main>
        </div>
    );
}
