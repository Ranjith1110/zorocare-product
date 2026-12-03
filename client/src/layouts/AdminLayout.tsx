import type { FC } from 'react';
import { Outlet } from 'react-router-dom';
import AdminNavbar from '../components/admin/AdminNavbar';

const AdminLayout: FC = () => {
    return (
        <div className="min-h-dvh w-full relative flex flex-col bg-canvas">
            <div className="mx-auto w-full max-w-[1600px] relative z-10 flex flex-col min-h-dvh">
                <AdminNavbar />
                <main className="zc-main flex-1 p-4 sm:p-6 lg:p-8">
                    <Outlet />
                </main>
            </div>
        </div>
    );
};

export default AdminLayout;