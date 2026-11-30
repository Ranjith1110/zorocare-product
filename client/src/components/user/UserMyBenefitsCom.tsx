import type { FC } from 'react';
import {
    FiShield, FiClock, FiCheckCircle, FiDollarSign,
    FiMonitor, FiActivity, FiEye, FiTruck, FiHeart,
    FiFileText, FiArrowRight, FiChevronDown, FiHeadphones,
    FiCalendar, FiAlertCircle
} from 'react-icons/fi';
import { TbBuildingCommunity, TbDental } from "react-icons/tb";

import Button from '../common/Button';

const UserMyBenefitsCom: FC = () => {

    const kpiData = [
        { title: 'Total Services', value: '12', subtitle: 'Covered in your plan', icon: <FiShield className="w-6 h-6" />, color: 'text-app-link', bg: 'bg-app-selected' },
        { title: 'Used Services', value: '8', subtitle: 'This plan year', icon: <FiCheckCircle className="w-6 h-6" />, color: 'text-emerald-500', bg: 'bg-emerald-50' },
        { title: 'Available Services', value: '4', subtitle: 'Ready to use', icon: <FiClock className="w-6 h-6" />, color: 'text-blue-500', bg: 'bg-blue-50' },
        { title: 'Expiring Soon', value: '1', subtitle: 'Within 30 days', icon: <FiAlertCircle className="w-6 h-6" />, color: 'text-orange-500', bg: 'bg-orange-50' },
        { title: 'Total Benefit Value', value: '₹2,25,000', subtitle: 'Per member / Year', icon: <FiDollarSign className="w-6 h-6" />, color: 'text-red-500', bg: 'bg-red-50' },
    ];

    const benefitsAtGlance = [
        { service: 'Doctor Consultation', used: '8', available: 'Unlimited', limit: 'Unlimited', status: 'Unlimited', icon: <FiMonitor />, color: 'text-app-link', bg: 'bg-app-selected', statusClass: 'bg-emerald-50 text-emerald-600' },
        { service: 'Health Checkups', used: '1', available: '1', limit: '2 / Year', status: 'Good', icon: <FiActivity />, color: 'text-blue-500', bg: 'bg-blue-50', statusClass: 'bg-emerald-50 text-emerald-600' },
        { service: 'Dental Checkup', used: '0', available: '1', limit: '1 / Year', status: 'Available', icon: <TbDental />, color: 'text-emerald-500', bg: 'bg-emerald-50', statusClass: 'bg-blue-50 text-blue-600' },
        { service: 'Eye Checkup', used: '0', available: '1', limit: '1 / Year', status: 'Available', icon: <FiEye />, color: 'text-orange-500', bg: 'bg-orange-50', statusClass: 'bg-blue-50 text-blue-600' },
        { service: 'Ambulance Services', used: '0', available: '2', limit: '2 / Year', status: 'Available', icon: <FiTruck />, color: 'text-red-500', bg: 'bg-red-50', statusClass: 'bg-blue-50 text-blue-600' },
        { service: 'Wellness Programs', used: '0', available: 'Unlimited', limit: 'Unlimited', status: 'Unlimited', icon: <FiHeart />, color: 'text-purple-500', bg: 'bg-purple-50', statusClass: 'bg-emerald-50 text-emerald-600' },
        { service: 'Care Programs', used: '1', available: '1', limit: '2 / Year', status: 'Good', icon: <FiShield />, color: 'text-teal-500', bg: 'bg-teal-50', statusClass: 'bg-emerald-50 text-emerald-600' },
        { service: 'Diagnostics', used: '1', available: '1', limit: '2 / Year', status: 'Good', icon: <FiFileText />, color: 'text-yellow-500', bg: 'bg-yellow-50', statusClass: 'bg-emerald-50 text-emerald-600' },
    ];

    const coveredServices = [
        { title: 'Doctor Consultation', desc: 'General Physician, Specialists Online & In-person', limit: 'Unlimited', icon: <FiMonitor />, color: 'text-app-link', bg: 'bg-app-selected', limitClass: 'text-app-link bg-app-selected' },
        { title: 'Health Checkups', desc: 'Basic, Advanced & Full Body Checkups', limit: '2 / Year', icon: <FiActivity />, color: 'text-blue-500', bg: 'bg-blue-50', limitClass: 'text-blue-600 bg-blue-50' },
        { title: 'Dental Checkup', desc: 'Basic Dental Screening & Consultation', limit: '1 / Year', icon: <TbDental />, color: 'text-emerald-500', bg: 'bg-emerald-50', limitClass: 'text-emerald-600 bg-emerald-50' },
        { title: 'Eye Checkup', desc: 'Vision Screening & Consultation', limit: '1 / Year', icon: <FiEye />, color: 'text-orange-500', bg: 'bg-orange-50', limitClass: 'text-orange-600 bg-orange-50' },
        { title: 'Ambulance Services', desc: 'Emergency Ambulance Across Pan India', limit: '2 / Year', icon: <FiTruck />, color: 'text-red-500', bg: 'bg-red-50', limitClass: 'text-red-600 bg-red-50' },
        { title: 'Wellness Programs', desc: 'Yoga, Fitness, Mental Wellness Programs', limit: 'Unlimited', icon: <FiHeart />, color: 'text-purple-500', bg: 'bg-purple-50', limitClass: 'text-app-link bg-app-selected' },
        { title: 'Care Programs', desc: 'Elder Care, Mother & Child Care and more', limit: '2 / Year', icon: <FiShield />, color: 'text-teal-500', bg: 'bg-teal-50', limitClass: 'text-teal-600 bg-teal-50' },
        { title: 'Diagnostics', desc: 'Lab Tests & Home Collection Services', limit: '2 / Year', icon: <FiFileText />, color: 'text-yellow-500', bg: 'bg-yellow-50', limitClass: 'text-yellow-600 bg-yellow-50' },
    ];

    return (
        <div className="w-full space-y-4 animate-in fade-in duration-150 pb-10">

            {/* Header Section */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-5">
                <div>
                    <h2 className="font-heading text-2xl font-bold text-app-text leading-tight mb-1">My Benefits</h2>
            <p className="dashboard-sample">Sample data</p>
                    <p className="text-[13px] text-app-muted font-medium">Explore your corporate health benefits and the services covered under your plan.</p>
                </div>

                <div className="flex items-center gap-4 sm:gap-4 bg-app-surface border border-app-border p-2 pr-4 rounded-md shadow-sm self-start lg:self-auto">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-md bg-app-selected flex items-center justify-center text-app-link shrink-0">
                            <TbBuildingCommunity className="w-5 h-5" />
                        </div>
                        <div>
                            <p className="text-[13px] sm:text-[14px] font-bold text-app-text leading-tight">Premium Corporate Plan</p>
                            <p className="text-[11px] text-app-muted font-medium mt-0.5">Innova Technologies</p>
                        </div>
                    </div>
                    <div className="w-[1px] h-10 bg-app-border hidden sm:block"></div>
                    <div className="hidden sm:block">
                        <p className="text-[10px] font-bold text-app-muted uppercase tracking-wider mb-0.5">Valid Till</p>
                        <p className="text-[13px] font-bold text-app-link">31 Mar 2027</p>
                    </div>
                    <Button variant="secondary" className="!bg-app-surface !border-[#5301ab]/20 !text-app-link hover:!bg-app-selected shrink-0 hidden sm:flex">
                        Plan Details
                    </Button>
                </div>
            </div>

            {/* Top KPIs */}
            <div className="metric-grid grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4 lg:gap-4">
                {kpiData.map((kpi, index) => (
                    <div key={index} className="bg-app-surface p-4 rounded-md border border-app-divider shadow-none flex flex-col justify-center hover:shadow-sm transition-shadow">
                        <div className="flex items-center gap-4">
                            <div className={`w-12 h-12 rounded-md flex items-center justify-center shrink-0 ${kpi.bg} ${kpi.color}`}>
                                {kpi.icon}
                            </div>
                            <div>
                                <p className="text-[10px] font-bold text-app-muted uppercase tracking-wider mb-0.5">{kpi.title}</p>
                                <h3 className="font-heading text-xl font-bold text-app-text leading-none">{kpi.value}</h3>
                                <p className="text-[11px] font-medium text-app-muted mt-1">{kpi.subtitle}</p>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Middle Section: Benefits Glance & Expiring / Trends */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">

                {/* Your Benefits at a Glance (span 8) */}
                <div className="xl:col-span-8 bg-app-surface rounded-md border border-app-divider shadow-none p-4 md:p-4">
                    <h3 className="font-bold text-app-text text-[16px] mb-5">Your Benefits at a Glance</h3>

                    <div className="flex flex-col lg:flex-row gap-4 lg:gap-4 items-center lg:items-start">
                        {/* Donut Chart */}
                        <div className="relative w-48 h-48 shrink-0 flex items-center justify-center">
                            <svg className="w-full h-full transform -rotate-90 drop-shadow-sm" viewBox="0 0 36 36">
                                <path className="text-app-muted" strokeWidth="3.5" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                                <path className="text-app-link" strokeDasharray="66.7, 100" strokeWidth="3.5" strokeLinecap="round" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                            </svg>
                            <div className="absolute text-center flex flex-col items-center">
                                <p className="text-3xl font-black text-app-text leading-none">8<span className="text-[16px] text-app-muted font-bold">/12</span></p>
                                <p className="text-[11px] font-bold text-app-text uppercase mt-1 tracking-wider">Services Used</p>
                                <p className="text-[12px] font-bold text-app-link mt-0.5">66.7%</p>
                            </div>
                        </div>

                        {/* List/Table */}
                        <div className="flex-1 w-full">
                            <div role="region" tabIndex={0} aria-label="Scrollable records" className="w-full overflow-x-auto   [scrollbar-width:thin]">
                                <table className="w-full text-left border-collapse min-w-[500px]">
                                    <thead>
                                        <tr>
                                            <th className="px-2 py-3 text-[11px] font-bold text-app-muted uppercase tracking-wider border-b border-app-divider">Service Category</th>
                                            <th className="px-2 py-3 text-[11px] font-bold text-app-muted uppercase tracking-wider border-b border-app-divider text-center">Used</th>
                                            <th className="px-2 py-3 text-[11px] font-bold text-app-muted uppercase tracking-wider border-b border-app-divider text-center">Available</th>
                                            <th className="px-2 py-3 text-[11px] font-bold text-app-muted uppercase tracking-wider border-b border-app-divider text-center">Limit</th>
                                            <th className="px-2 py-3 text-[11px] font-bold text-app-muted uppercase tracking-wider border-b border-app-divider text-center">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-app-divider">
                                        {benefitsAtGlance.map((item, idx) => (
                                            <tr key={idx} className="hover:bg-app-subtle/50 transition-colors">
                                                <td className="px-2 py-3 whitespace-nowrap">
                                                    <div className="flex items-center gap-3">
                                                        <div className={`w-8 h-8 rounded-md flex items-center justify-center ${item.bg} ${item.color}`}>
                                                            {item.icon}
                                                        </div>
                                                        <span className="text-[13px] font-bold text-app-secondary">{item.service}</span>
                                                    </div>
                                                </td>
                                                <td className="px-2 py-3 whitespace-nowrap text-[13px] font-bold text-app-text text-center">{item.used}</td>
                                                <td className="px-2 py-3 whitespace-nowrap text-[13px] font-bold text-app-text text-center">{item.available}</td>
                                                <td className="px-2 py-3 whitespace-nowrap text-[12px] font-medium text-app-muted text-center">{item.limit}</td>
                                                <td className="px-2 py-3 whitespace-nowrap text-center">
                                                    <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold tracking-wide ${item.statusClass}`}>
                                                        {item.status}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            <div className="mt-4 pt-2">
                                <Button variant="secondary" className="!bg-app-surface !border-[#5301ab]/20 !text-app-link hover:!bg-app-selected w-fit" icon={<FiArrowRight className="w-4 h-4" />}>
                                    View All Benefits Details
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Side (span 4) */}
                <div className="xl:col-span-4 space-y-4 flex flex-col">

                    {/* Benefits Expiring Soon */}
                    <div className="bg-app-surface p-4 rounded-md border border-app-divider shadow-none">
                        <div className="flex items-center justify-between mb-4 border-b border-app-divider pb-3">
                            <h3 className="font-bold text-app-text text-[15px]">Benefits Expiring Soon</h3>
                            <a href="#" className="text-[12px] font-bold text-app-link hover:underline">View All</a>
                        </div>

                        <div className="bg-orange-50/50 border border-orange-100 p-4 rounded-md flex items-start gap-3 mb-4">
                            <div className="w-8 h-8 bg-orange-100 text-orange-500 rounded-md flex items-center justify-center shrink-0">
                                <FiCalendar className="w-4 h-4" />
                            </div>
                            <div>
                                <h4 className="text-[13px] font-bold text-app-text leading-tight">1 Benefit Expiring Soon</h4>
                                <p className="text-[11px] text-app-secondary mt-1">These benefits will reset after 31 Mar 2027</p>
                            </div>
                        </div>

                        <div className="flex items-center justify-between p-3 rounded-md border border-app-divider bg-app-subtle/50">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-app-surface border border-app-divider rounded-md flex items-center justify-center text-orange-500 shadow-sm">
                                    <FiCalendar className="w-5 h-5" />
                                </div>
                                <div>
                                    <h4 className="text-[13px] font-bold text-app-text leading-tight">Health Checkup</h4>
                                    <p className="text-[11px] text-app-muted mt-0.5">Expires on 31 Mar 2027</p>
                                </div>
                            </div>
                            <span className="text-[12px] font-bold text-app-secondary">1 / 2 Used</span>
                        </div>
                    </div>

                    {/* Usage Trend */}
                    <div className="bg-app-surface p-4 rounded-md border border-app-divider shadow-none flex-1 flex flex-col">
                        <div className="flex items-center justify-between mb-5">
                            <h3 className="font-bold text-app-text text-[15px]">Usage Trend</h3>
                            <button className="flex items-center gap-1.5 text-[11px] font-bold text-app-secondary bg-app-subtle px-2.5 py-1 rounded-md border border-app-divider hover:bg-app-subtle transition-colors">
                                Yearly <FiChevronDown className="w-3.5 h-3.5" />
                            </button>
                        </div>

                        <div className="flex items-center gap-4 mb-4 justify-end">
                            <div className="flex items-center gap-1.5">
                                <div className="w-3 h-1 bg-[#5301ab] rounded-full"></div>
                                <span className="text-[10px] font-bold text-app-muted uppercase tracking-wider">Used Services</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <div className="w-3 h-1 bg-app-border rounded-full border border-dashed border-app-border"></div>
                                <span className="text-[10px] font-bold text-app-muted uppercase tracking-wider">Available Services</span>
                            </div>
                        </div>

                        <div className="flex-1 relative min-h-[140px] w-full mt-2">
                            <div className="absolute left-0 top-0 bottom-6 flex flex-col justify-between text-[10px] text-app-muted font-semibold h-full pb-6">
                                <span>15</span><span>10</span><span>5</span><span>0</span>
                            </div>
                            <div className="absolute left-6 right-0 top-0 bottom-0">
                                <svg viewBox="0 0 100 40" className="w-full h-full" preserveAspectRatio="none">
                                    <defs>
                                        <linearGradient id="trendGradient" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="var(--app-chart-primary)" stopOpacity="0.15" />
                                            <stop offset="100%" stopColor="var(--app-chart-primary)" stopOpacity="0" />
                                        </linearGradient>
                                    </defs>
                                    <path d="M0,35 L10,32 L20,30 L30,28 L40,26 L50,23 L60,20 L70,18 L80,15 L90,12 L100,10" fill="none" stroke="#9ca3af" strokeWidth="1" strokeDasharray="2 2" />
                                    <path d="M0,35 Q10,25 20,22 T40,20 T60,15 T80,10 L80,40 L0,40 Z" fill="url(#trendGradient)" />
                                    <path d="M0,35 Q10,25 20,22 T40,20 T60,15 T80,10" fill="none" stroke="var(--app-chart-primary)" strokeWidth="1.5" />
                                    <circle cx="10" cy="28.5" r="1.5" fill="var(--app-chart-primary)" />
                                    <circle cx="25" cy="21" r="1.5" fill="var(--app-chart-primary)" />
                                    <circle cx="45" cy="19" r="1.5" fill="var(--app-chart-primary)" />
                                    <circle cx="65" cy="12.5" r="1.5" fill="var(--app-chart-primary)" />
                                    <text x="10" y="25" fontSize="4" fill="var(--app-chart-primary)" fontWeight="bold" textAnchor="middle">2</text>
                                    <text x="25" y="18" fontSize="4" fill="var(--app-chart-primary)" fontWeight="bold" textAnchor="middle">4</text>
                                    <text x="45" y="16" fontSize="4" fill="var(--app-chart-primary)" fontWeight="bold" textAnchor="middle">5</text>
                                    <text x="65" y="9.5" fontSize="4" fill="var(--app-chart-primary)" fontWeight="bold" textAnchor="middle">8</text>
                                </svg>
                                <div className="absolute bottom-0 left-0 right-0 flex justify-between text-[9px] font-semibold text-app-muted px-2">
                                    <span>Apr</span><span>May</span><span>Jun</span><span>Jul</span><span>Aug</span><span>Sep</span><span>Oct</span><span>Nov</span><span>Dec</span><span>Jan</span><span>Feb</span><span>Mar</span>
                                </div>
                            </div>
                        </div>
                    </div>

                </div>
            </div>

            {/* Bottom Grid: What's Covered */}
            <div>
                <h3 className="font-bold text-app-text text-[18px] mb-4 px-2">What's Covered in Your Plan?</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-4">
                    {coveredServices.map((service, idx) => (
                        <div key={idx} className="bg-app-surface p-4 rounded-md border border-app-divider shadow-none flex flex-col hover:shadow-sm transition-shadow group">
                            <div className="flex items-center justify-between mb-4">
                                <div className={`w-12 h-12 rounded-md flex items-center justify-center shrink-0 ${service.bg} ${service.color} group-hover:scale-110 transition-transform`}>
                                    {service.icon}
                                </div>
                                <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold tracking-wide ${service.limitClass}`}>
                                    {service.limit}
                                </span>
                            </div>
                            <h4 className="font-bold text-[14px] text-app-text mb-1">{service.title}</h4>
                            <p className="text-[12px] text-app-muted font-medium leading-relaxed">{service.desc}</p>
                        </div>
                    ))}
                </div>
            </div>

            {/* Support Banner */}
            <div className="bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-100 rounded-md p-4 md:p-4 flex flex-col md:flex-row items-center justify-between gap-4 shadow-sm relative overflow-hidden">
                <div className="absolute -right-10 -top-10 w-40 h-40 bg-app-selected rounded-full blur-2xl z-0"></div>
                <div className="flex items-center gap-4 relative z-10">
                    <div className="w-14 h-14 bg-app-surface text-app-link rounded-md flex items-center justify-center shrink-0 shadow-sm border border-purple-100">
                        <FiHeadphones className="w-7 h-7" />
                    </div>
                    <div>
                        <h3 className="font-bold text-[16px] text-app-text leading-tight mb-1">Need help understanding your benefits?</h3>
                        <p className="text-[13px] text-app-secondary font-medium">Our care team is available 24x7 to help you.</p>
                    </div>
                </div>
                <div className="relative z-10 w-full md:w-auto">
                    <Button variant="primary" className="!bg-[#5301ab] hover:!bg-[#43008a] w-full sm:w-auto shadow-sm shadow-none/20" icon={<FiHeadphones className="w-4 h-4" />}>
                        Contact Care Team
                    </Button>
                </div>
            </div>

        </div>
    );
};

export default UserMyBenefitsCom;