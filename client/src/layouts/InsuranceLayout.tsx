import type { FC } from 'react';
import { Outlet } from 'react-router-dom';
import InsuranceNavbar from '../components/insurance/InsuranceNavbar';

const InsuranceLayout: FC = () => {
    return (
        <div className="min-h-dvh w-full relative flex flex-col bg-canvas">
            <div className="mx-auto w-full max-w-[1600px] relative z-10 flex flex-col min-h-dvh">
                <InsuranceNavbar />
                <main className="zc-main flex-1 p-4 sm:p-6 lg:p-8">
                    <Outlet />
                </main>
            </div>
        </div>
    );
};

export default InsuranceLayout;