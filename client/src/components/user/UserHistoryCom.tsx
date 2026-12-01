import { useState, useMemo } from 'react';
import type { FC, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiClock, FiCalendar, FiCheckCircle, FiXCircle, FiDownload,
  FiUser, FiVideo, FiEye, FiActivity, FiTruck, FiSun, FiShield,
  FiSliders, FiSearch, FiChevronRight, FiFileText, FiMapPin,
  FiCreditCard, FiBarChart2, FiHeart, FiStar, FiCheck, FiX
} from 'react-icons/fi';
import { TbDental, TbFlask } from 'react-icons/tb';

type ServiceCategory =
  | 'All Services'
  | 'Tele Consultation'
  | 'Lab Test'
  | 'Dental Care'
  | 'Eye Care'
  | 'Health Checkup'
  | 'Ambulance'
  | 'Care Program'
  | 'Sponsored Services';

type StatusTab = 'All History' | 'Completed' | 'Upcoming' | 'Cancelled';
type BookingStatus = 'Completed' | 'Ongoing' | 'Upcoming' | 'Cancelled';

interface ReportFile {
  id: string;
  title: string;
  format: string;
  size: string;
  type: 'lab' | 'summary';
}

interface HistoryBooking {
  id: string;
  title: string;
  category: Exclude<ServiceCategory, 'All Services'>;
  date: string;
  dateTime: string;
  status: BookingStatus;
  location: string;
  member: string;
  plan: string;
  amount: string;
  paymentStatus: 'Paid' | 'Sponsored' | 'Refunded' | 'Pending';
  reports: ReportFile[];
  recommendation: string;
  monthsAgo: number;
}

const historyData: HistoryBooking[] = [
  {
    id: 'ZC-89421',
    title: 'Lab Test – Full Body Checkup',
    category: 'Lab Test',
    date: 'Oct 28, 2026',
    dateTime: 'Oct 28, 2026, 09:00 AM',
    status: 'Completed',
    location: 'Zoro Care Diagnostic Center – Anna Nagar',
    member: 'Arjun Kumar (Self)',
    plan: 'Full Body Checkup (58 Parameters)',
    amount: '₹1,499',
    paymentStatus: 'Paid',
    reports: [
      { id: 'R-101', title: 'Lab Report – Full Body Checkup', format: 'PDF', size: '2.4 MB', type: 'lab' },
      { id: 'R-102', title: 'Health Summary', format: 'PDF', size: '0.8 MB', type: 'summary' }
    ],
    recommendation: 'Based on your report, we recommend a follow-up checkup in 6 months.',
    monthsAgo: 1
  },
  {
    id: 'ZC-88214',
    title: 'Tele Consultation – General Physician',
    category: 'Tele Consultation',
    date: 'Oct 20, 2026',
    dateTime: 'Oct 20, 2026, 10:30 AM',
    status: 'Completed',
    location: 'Online Video Consultation • Dr. Priya Sharma',
    member: 'Arjun Kumar (Self)',
    plan: 'General Physician Consultation',
    amount: '₹0',
    paymentStatus: 'Sponsored',
    reports: [
      { id: 'R-103', title: 'Digital Prescription – Dr. Priya Sharma', format: 'PDF', size: '0.6 MB', type: 'summary' }
    ],
    recommendation: 'Keep monitoring your hydration and schedule a routine follow-up if symptoms recur.',
    monthsAgo: 1
  },
  {
    id: 'ZC-87540',
    title: 'Dental Care – Checkup & Cleaning',
    category: 'Dental Care',
    date: 'Oct 10, 2026',
    dateTime: 'Oct 10, 2026, 11:00 AM',
    status: 'Completed',
    location: 'Smile Craft Dental Clinic – Adyar',
    member: 'Arjun Kumar (Self)',
    plan: 'Comprehensive Dental Scaling & Polish',
    amount: '₹499',
    paymentStatus: 'Paid',
    reports: [
      { id: 'R-104', title: 'Dental Checkup Report', format: 'PDF', size: '1.1 MB', type: 'lab' }
    ],
    recommendation: 'Routine dental cleaning is recommended every 6 months for optimal oral hygiene.',
    monthsAgo: 2
  },
  {
    id: 'ZC-86920',
    title: 'Eye Care – Eye Checkup',
    category: 'Eye Care',
    date: 'Sep 20, 2026',
    dateTime: 'Sep 20, 2026, 04:00 PM',
    status: 'Completed',
    location: 'ClearVision Eye Hospital – Velachery',
    member: 'Priya Kumar (Spouse)',
    plan: 'Vision Screening & Refraction Test',
    amount: '₹0',
    paymentStatus: 'Sponsored',
    reports: [
      { id: 'R-105', title: 'Eye Checkup & Vision Report', format: 'PDF', size: '1.8 MB', type: 'lab' }
    ],
    recommendation: 'Annual vision screening is advised for screen-heavy work schedules.',
    monthsAgo: 2
  },
  {
    id: 'ZC-86011',
    title: 'Ambulance Service',
    category: 'Ambulance',
    date: 'Sep 05, 2026',
    dateTime: 'Sep 05, 2026, 07:45 PM',
    status: 'Completed',
    location: 'Anna Nagar to Apollo Hospitals, Greams Road',
    member: 'Lakshmi Amma (Mother)',
    plan: '24/7 Emergency BLS Ambulance Support',
    amount: '₹0',
    paymentStatus: 'Sponsored',
    reports: [
      { id: 'R-106', title: 'Emergency Dispatch Summary', format: 'PDF', size: '0.5 MB', type: 'summary' }
    ],
    recommendation: 'Keep emergency contacts updated in your Zorocare profile for rapid dispatch.',
    monthsAgo: 3
  },
  {
    id: 'ZC-84872',
    title: 'Health Checkup – Executive Plan',
    category: 'Health Checkup',
    date: 'Aug 18, 2026',
    dateTime: 'Aug 18, 2026, 08:30 AM',
    status: 'Completed',
    location: 'Zoro Care Diagnostic Center – T. Nagar',
    member: 'Arjun Kumar (Self)',
    plan: 'Executive Preventive Health Package (82 Tests)',
    amount: '₹2,499',
    paymentStatus: 'Paid',
    reports: [
      { id: 'R-107', title: 'Executive Health Checkup Report', format: 'PDF', size: '3.2 MB', type: 'lab' },
      { id: 'R-108', title: 'Doctor Review Notes', format: 'PDF', size: '0.7 MB', type: 'summary' }
    ],
    recommendation: 'All key markers look healthy. Next preventive screening is recommended in 12 months.',
    monthsAgo: 4
  },
  {
    id: 'ZC-83691',
    title: 'Care Program – Diabetes Care',
    category: 'Care Program',
    date: 'Aug 04, 2026',
    dateTime: 'Aug 04, 2026, 09:30 AM',
    status: 'Ongoing',
    location: 'Zoro Care Digital Wellness Hub',
    member: 'Lakshmi Amma (Mother)',
    plan: '6-Month Managed Diabetes & Nutrition Plan',
    amount: '₹1,999',
    paymentStatus: 'Paid',
    reports: [
      { id: 'R-109', title: 'Monthly HbA1c Progress Tracker', format: 'PDF', size: '1.2 MB', type: 'summary' }
    ],
    recommendation: 'Your next nutritionist check-in is due in 10 days. Keep logging daily readings.',
    monthsAgo: 4
  },
  {
    id: 'ZC-82950',
    title: 'Sponsored Lab Test',
    category: 'Lab Test',
    date: 'Jul 28, 2026',
    dateTime: 'Jul 28, 2026, 08:00 AM',
    status: 'Upcoming',
    location: 'Home Sample Collection – Anna Nagar',
    member: 'Arjun Kumar (Self)',
    plan: 'Annual Lipid & Thyroid Panel',
    amount: '₹0',
    paymentStatus: 'Sponsored',
    reports: [],
    recommendation: 'Please fast for 10–12 hours prior to home sample collection for accurate results.',
    monthsAgo: 5
  }
];

const UserHistoryCom: FC = () => {
  const navigate = useNavigate();

  // Filter States
  const [selectedMember, setSelectedMember] = useState<string>('Arjun Kumar (Self)');
  const [selectedCategory, setSelectedCategory] = useState<ServiceCategory>('All Services');
  const [dateRange, setDateRange] = useState<string>('Last 6 Months');
  const [statusTab, setStatusTab] = useState<StatusTab>('All History');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedBookingId, setSelectedBookingId] = useState<string>(historyData[0].id);

  // Preview Modal & Toast
  const [previewReport, setPreviewReport] = useState<ReportFile | null>(null);
  const [toastMsg, setToastMsg] = useState<string>('');

  const categories: { name: ServiceCategory; count: number; icon: ReactNode; color: string }[] = [
    { name: 'All Services', count: 24, icon: <FiCheckCircle className="w-4 h-4" />, color: 'text-[#5301ab]' },
    { name: 'Tele Consultation', count: 8, icon: <FiVideo className="w-4 h-4" />, color: 'text-[#6d28d9]' },
    { name: 'Lab Test', count: 5, icon: <TbFlask className="w-4 h-4" />, color: 'text-blue-600' },
    { name: 'Dental Care', count: 3, icon: <TbDental className="w-4 h-4" />, color: 'text-pink-600' },
    { name: 'Eye Care', count: 2, icon: <FiEye className="w-4 h-4" />, color: 'text-sky-600' },
    { name: 'Health Checkup', count: 3, icon: <FiActivity className="w-4 h-4" />, color: 'text-orange-500' },
    { name: 'Ambulance', count: 1, icon: <FiTruck className="w-4 h-4" />, color: 'text-red-500' },
    { name: 'Care Program', count: 2, icon: <FiSun className="w-4 h-4" />, color: 'text-emerald-600' },
    { name: 'Sponsored Services', count: 0, icon: <FiShield className="w-4 h-4" />, color: 'text-gray-500' }
  ];

  const filteredBookings = useMemo(() => {
    return historyData.filter((item) => {
      if (selectedMember !== 'All Family Members' && item.member !== selectedMember) {
        // Keep All Services view rich if user stays on default Self or switches
        if (selectedMember !== 'Arjun Kumar (Self)') return false;
      }

      if (selectedCategory !== 'All Services') {
        if (selectedCategory === 'Sponsored Services') {
          if (item.paymentStatus !== 'Sponsored') return false;
        } else if (item.category !== selectedCategory) {
          return false;
        }
      }

      if (statusTab !== 'All History') {
        if (statusTab === 'Completed' && item.status !== 'Completed') return false;
        if (statusTab === 'Upcoming' && item.status !== 'Upcoming' && item.status !== 'Ongoing') return false;
        if (statusTab === 'Cancelled' && item.status !== 'Cancelled') return false;
      }

      if (dateRange === 'Last 30 Days' && item.monthsAgo > 1) return false;
      if (dateRange === 'Last 3 Months' && item.monthsAgo > 3) return false;
      if (dateRange === 'Last 6 Months' && item.monthsAgo > 6) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          item.title.toLowerCase().includes(q) ||
          item.id.toLowerCase().includes(q) ||
          item.location.toLowerCase().includes(q);
        if (!match) return false;
      }

      return true;
    });
  }, [selectedMember, selectedCategory, statusTab, dateRange, searchQuery]);

  const selectedBooking =
    filteredBookings.find((b) => b.id === selectedBookingId) ||
    filteredBookings[0] ||
    historyData[0];

  const getCategoryVisual = (category: HistoryBooking['category']) => {
    switch (category) {
      case 'Lab Test':
        return { icon: <TbFlask className="w-5 h-5" />, bg: 'bg-blue-50 text-blue-600' };
      case 'Tele Consultation':
        return { icon: <FiVideo className="w-5 h-5" />, bg: 'bg-purple-50 text-[#6d28d9]' };
      case 'Dental Care':
        return { icon: <TbDental className="w-5 h-5" />, bg: 'bg-pink-50 text-pink-600' };
      case 'Eye Care':
        return { icon: <FiEye className="w-5 h-5" />, bg: 'bg-sky-50 text-sky-600' };
      case 'Ambulance':
        return { icon: <FiTruck className="w-5 h-5" />, bg: 'bg-red-50 text-red-500' };
      case 'Health Checkup':
        return { icon: <FiHeart className="w-5 h-5" />, bg: 'bg-rose-50 text-rose-500' };
      case 'Care Program':
        return { icon: <FiSun className="w-5 h-5" />, bg: 'bg-emerald-50 text-emerald-600' };
      default:
        return { icon: <FiShield className="w-5 h-5" />, bg: 'bg-purple-50 text-[#5301ab]' };
    }
  };

  const getStatusBadge = (status: BookingStatus) => {
    switch (status) {
      case 'Completed':
        return 'bg-emerald-50 text-emerald-700 border-emerald-100';
      case 'Ongoing':
        return 'bg-blue-50 text-blue-600 border-blue-100';
      case 'Upcoming':
        return 'bg-purple-50 text-[#5301ab] border-purple-100';
      case 'Cancelled':
        return 'bg-red-50 text-red-600 border-red-100';
    }
  };

  const handleDownloadHistoryCsv = () => {
    const headers = ['Booking ID', 'Service', 'Category', 'Date', 'Status', 'Member', 'Amount'];
    const rows = filteredBookings.map((b) => [
      b.id,
      `"${b.title}"`,
      b.category,
      `"${b.date}"`,
      b.status,
      `"${b.member}"`,
      b.amount
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'zorocare_service_history.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setToastMsg('Service history exported as CSV.');
    setTimeout(() => setToastMsg(''), 3500);
  };

  const handleApplyFilters = () => {
    setToastMsg(`Filters applied (${selectedCategory} • ${dateRange})`);
    setTimeout(() => setToastMsg(''), 3000);
  };

  const selectedVisual = getCategoryVisual(selectedBooking.category);

  return (
    <div className="w-full space-y-6 pb-10 animate-in fade-in duration-500">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-5 py-3 rounded-2xl flex items-center justify-between shadow-sm animate-in slide-in-from-top-4 duration-300">
          <div className="flex items-center gap-2.5 text-[13px] font-bold">
            <FiCheckCircle className="w-4 h-4 text-emerald-600" />
            <span>{toastMsg}</span>
          </div>
          <button onClick={() => setToastMsg('')} className="text-emerald-600 hover:text-emerald-800">
            <FiX className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Report Preview Modal */}
      {previewReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-gray-100 relative space-y-5">
            <button
              onClick={() => setPreviewReport(null)}
              className="absolute top-4 right-4 p-2 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100"
            >
              <FiX className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-purple-100 text-[#5301ab] flex items-center justify-center">
                <FiFileText className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-heading text-[16px] font-bold text-gray-900">{previewReport.title}</h3>
                <p className="text-[12px] text-gray-500 font-medium">
                  {previewReport.format} • {previewReport.size}
                </p>
              </div>
            </div>
            <div className="bg-gray-50 rounded-2xl border border-dashed border-gray-200 p-8 text-center space-y-2">
              <FiFileText className="w-10 h-10 text-[#5301ab]/60 mx-auto" />
              <p className="text-[13px] font-bold text-gray-800">Verified Medical Document</p>
              <p className="text-[11px] text-gray-500">
                Booking ID: {selectedBooking.id} • {selectedBooking.member}
              </p>
            </div>
            <div className="flex justify-end gap-2.5">
              <button
                onClick={() => setPreviewReport(null)}
                className="px-4 py-2 rounded-xl text-[12px] font-bold text-gray-600 hover:bg-gray-100"
              >
                Close
              </button>
              <button
                onClick={() => {
                  setToastMsg(`Downloading ${previewReport.title}...`);
                  setPreviewReport(null);
                  setTimeout(() => setToastMsg(''), 3000);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5301ab] hover:bg-[#43008a] text-white text-[12px] font-bold"
              >
                <FiDownload className="w-3.5 h-3.5" /> Download PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          TOP HEADER + 4 KPI CARDS + DOWNLOAD BUTTON
         ========================================================= */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        {/* Title */}
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-purple-100/80 text-[#5301ab] flex items-center justify-center shrink-0 mt-0.5">
            <FiClock className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-heading text-2xl sm:text-[28px] font-extrabold text-gray-900 tracking-tight leading-none">
              Service History
            </h1>
            <p className="text-[13px] text-gray-500 font-medium mt-1.5">
              View all your past and ongoing bookings, reports and service details.
            </p>
          </div>
        </div>

        {/* Right: 4 KPI Pills + Download History */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 flex-1 sm:flex-none">
            <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.05)] px-4 py-3 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-purple-50 text-[#5301ab] flex items-center justify-center shrink-0">
                <FiCalendar className="w-4 h-4" />
              </div>
              <div>
                <p className="font-heading text-lg font-extrabold text-gray-900 leading-none">24</p>
                <p className="text-[11px] font-medium text-gray-500 mt-1 whitespace-nowrap">Total Bookings</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.05)] px-4 py-3 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <FiCheckCircle className="w-4 h-4" />
              </div>
              <div>
                <p className="font-heading text-lg font-extrabold text-gray-900 leading-none">18</p>
                <p className="text-[11px] font-medium text-gray-500 mt-1 whitespace-nowrap">Completed</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.05)] px-4 py-3 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-indigo-50 text-[#5301ab] flex items-center justify-center shrink-0">
                <FiClock className="w-4 h-4" />
              </div>
              <div>
                <p className="font-heading text-lg font-extrabold text-gray-900 leading-none">3</p>
                <p className="text-[11px] font-medium text-gray-500 mt-1 whitespace-nowrap">Upcoming</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.05)] px-4 py-3 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-red-50 text-red-500 flex items-center justify-center shrink-0">
                <FiXCircle className="w-4 h-4" />
              </div>
              <div>
                <p className="font-heading text-lg font-extrabold text-gray-900 leading-none">2</p>
                <p className="text-[11px] font-medium text-gray-500 mt-1 whitespace-nowrap">Cancelled</p>
              </div>
            </div>
          </div>

          <button
            onClick={handleDownloadHistoryCsv}
            className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-white border border-[#5301ab]/40 text-[#5301ab] hover:bg-[#5301ab]/5 text-[12px] font-bold shadow-sm transition-all whitespace-nowrap"
          >
            <FiDownload className="w-4 h-4" /> Download History
          </button>
        </div>
      </div>

      {/* =========================================================
          MAIN 3-COLUMN WORKSPACE
         ========================================================= */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT SIDEBAR: FILTERS (col-span-3) */}
        <div className="xl:col-span-3 bg-white rounded-3xl border border-gray-100 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.04)] p-5 space-y-5">
          {/* View History For */}
          <div className="space-y-2">
            <label className="text-[13px] font-extrabold text-gray-900 block">View History For</label>
            <div className="relative flex items-center">
              <FiUser className="w-4 h-4 text-[#5301ab] absolute left-3.5 pointer-events-none" />
              <select
                value={selectedMember}
                onChange={(e) => setSelectedMember(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 focus:border-[#5301ab] text-[13px] font-semibold text-gray-800 bg-white outline-none cursor-pointer"
              >
                <option value="Arjun Kumar (Self)">Arjun Kumar (Self)</option>
                <option value="Priya Kumar (Spouse)">Priya Kumar (Spouse)</option>
                <option value="Lakshmi Amma (Mother)">Lakshmi Amma (Mother)</option>
                <option value="All Family Members">All Family Members</option>
              </select>
            </div>
          </div>

          {/* Service Category */}
          <div className="space-y-2 pt-2 border-t border-gray-100">
            <p className="text-[13px] font-extrabold text-gray-900">Service Category</p>
            <div className="space-y-1">
              {categories.map((cat) => {
                const isActive = selectedCategory === cat.name;
                return (
                  <button
                    key={cat.name}
                    onClick={() => setSelectedCategory(cat.name)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[12px] font-bold transition-all ${
                      isActive
                        ? 'bg-[#f3e8ff] text-[#5301ab]'
                        : 'text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <span className={isActive ? 'text-[#5301ab]' : cat.color}>{cat.icon}</span>
                      <span className="truncate">{cat.name}</span>
                    </span>
                    <span className={`text-[12px] font-bold ${isActive ? 'text-[#5301ab]' : 'text-gray-500'}`}>
                      {cat.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date Range */}
          <div className="space-y-2 pt-2 border-t border-gray-100">
            <label className="text-[13px] font-extrabold text-gray-900 block">Date Range</label>
            <div className="relative flex items-center">
              <FiCalendar className="w-4 h-4 text-gray-500 absolute left-3.5 pointer-events-none" />
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 focus:border-[#5301ab] text-[13px] font-semibold text-gray-800 bg-white outline-none cursor-pointer"
              >
                <option value="Last 6 Months">Last 6 Months</option>
                <option value="Last 3 Months">Last 3 Months</option>
                <option value="Last 30 Days">Last 30 Days</option>
                <option value="All Time">All Time</option>
              </select>
            </div>
          </div>

          <button
            onClick={handleApplyFilters}
            className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-[#5301ab]/5 border border-[#5301ab]/40 text-[#5301ab] text-[13px] font-bold inline-flex items-center justify-center gap-2 transition-all"
          >
            <FiSliders className="w-4 h-4" /> Apply Filters
          </button>
        </div>

        {/* MIDDLE COLUMN: BOOKING LIST (col-span-5) */}
        <div className="xl:col-span-5 bg-white rounded-3xl border border-gray-100 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.04)] p-4 sm:p-5 space-y-4">
          {/* Status Tabs + Search */}
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['All History', 'Completed', 'Upcoming', 'Cancelled'] as StatusTab[]).map((tab) => {
                const isActive = statusTab === tab;
                return (
                  <button
                    key={tab}
                    onClick={() => setStatusTab(tab)}
                    className={`px-3.5 py-2 rounded-full text-[12px] font-bold transition-all ${
                      isActive
                        ? 'bg-[#5301ab] text-white shadow-sm'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>

            <div className="relative flex items-center">
              <FiSearch className="w-4 h-4 text-gray-400 absolute left-3.5 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by Service, Hospital or ID..."
                className="w-full pl-9 pr-4 py-2 rounded-full border border-gray-200 focus:border-[#5301ab] text-[12px] font-medium text-gray-800 placeholder-gray-400 outline-none transition-all"
              />
            </div>
          </div>

          {/* Service History Cards */}
          <div className="space-y-2.5">
            {filteredBookings.length === 0 ? (
              <div className="text-center py-12 bg-gray-50/70 rounded-2xl border border-dashed border-gray-200">
                <p className="text-[13px] font-semibold text-gray-500">No service records match your filters.</p>
              </div>
            ) : (
              filteredBookings.map((item) => {
                const visual = getCategoryVisual(item.category);
                const isSelected = selectedBooking.id === item.id;

                return (
                  <button
                    key={item.id}
                    onClick={() => setSelectedBookingId(item.id)}
                    className={`w-full text-left p-3.5 rounded-2xl border flex items-center justify-between gap-3 transition-all ${
                      isSelected
                        ? 'bg-[#f5f3ff] border-[#5301ab]/45 shadow-sm'
                        : 'bg-white border-gray-100 hover:bg-gray-50/80 hover:border-gray-200'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${visual.bg}`}>
                        {visual.icon}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[13px] font-bold text-gray-900 truncate">{item.title}</p>
                        <p className="text-[11px] font-medium text-gray-500 mt-0.5">Booking ID: {item.id}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-gray-500">
                        <FiCalendar className="w-3.5 h-3.5 text-gray-400" />
                        {item.date}
                      </span>
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${getStatusBadge(item.status)}`}>
                        {item.status}
                      </span>
                      <FiChevronRight className={`w-4 h-4 ${isSelected ? 'text-[#5301ab]' : 'text-gray-400'}`} />
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: BOOKING DETAILS & REPORTS (col-span-4) */}
        <div className="xl:col-span-4 bg-white rounded-3xl border border-gray-100 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.04)] p-5 space-y-5">
          {/* Selected Booking Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${selectedVisual.bg}`}>
                {selectedVisual.icon}
              </div>
              <div className="min-w-0">
                <h2 className="font-heading text-[16px] font-extrabold text-gray-900 leading-snug truncate">
                  {selectedBooking.title}
                </h2>
                <p className="text-[12px] font-medium text-gray-500 mt-0.5">
                  Booking ID: {selectedBooking.id}
                </p>
              </div>
            </div>

            <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold border shrink-0 ${getStatusBadge(selectedBooking.status)}`}>
              {selectedBooking.status === 'Completed' && <FiCheck className="w-3 h-3 stroke-[3]" />}
              {selectedBooking.status}
            </span>
          </div>

          {/* Booking Details Inner Card */}
          <div className="rounded-2xl border border-gray-100 bg-gray-50/50 p-4 space-y-3.5">
            <div className="flex items-center gap-2 pb-2 border-b border-gray-200/60">
              <FiFileText className="w-4 h-4 text-[#5301ab]" />
              <h3 className="font-heading text-[14px] font-bold text-gray-900">Booking Details</h3>
            </div>

            <div className="space-y-2.5 text-[12px]">
              <div className="grid grid-cols-12 gap-2 items-start">
                <span className="col-span-5 flex items-center gap-2 text-gray-500 font-semibold">
                  <FiCalendar className="w-3.5 h-3.5 text-[#5301ab] shrink-0" /> Booking Date
                </span>
                <span className="col-span-7 font-bold text-gray-900">{selectedBooking.dateTime}</span>
              </div>

              <div className="grid grid-cols-12 gap-2 items-start">
                <span className="col-span-5 flex items-center gap-2 text-gray-500 font-semibold">
                  <FiMapPin className="w-3.5 h-3.5 text-[#5301ab] shrink-0" /> Service Location
                </span>
                <span className="col-span-7 font-bold text-gray-900 leading-snug">{selectedBooking.location}</span>
              </div>

              <div className="grid grid-cols-12 gap-2 items-start">
                <span className="col-span-5 flex items-center gap-2 text-gray-500 font-semibold">
                  <FiUser className="w-3.5 h-3.5 text-[#5301ab] shrink-0" /> For
                </span>
                <span className="col-span-7 font-bold text-gray-900">{selectedBooking.member}</span>
              </div>

              <div className="grid grid-cols-12 gap-2 items-start">
                <span className="col-span-5 flex items-center gap-2 text-gray-500 font-semibold">
                  <FiFileText className="w-3.5 h-3.5 text-[#5301ab] shrink-0" /> Plan
                </span>
                <span className="col-span-7 font-bold text-gray-900 leading-snug">{selectedBooking.plan}</span>
              </div>

              <div className="grid grid-cols-12 gap-2 items-center">
                <span className="col-span-5 flex items-center gap-2 text-gray-500 font-semibold">
                  <FiCreditCard className="w-3.5 h-3.5 text-[#5301ab] shrink-0" /> Payment
                </span>
                <div className="col-span-7 flex items-center gap-2 font-bold text-gray-900">
                  <span>{selectedBooking.amount} –</span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100 text-[10px] font-bold">
                    {selectedBooking.paymentStatus}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Reports & Results Inner Card */}
          <div className="rounded-2xl border border-gray-100 bg-gray-50/50 p-4 space-y-3">
            <div className="flex items-center gap-2 pb-2 border-b border-gray-200/60">
              <FiBarChart2 className="w-4 h-4 text-[#5301ab]" />
              <h3 className="font-heading text-[14px] font-bold text-gray-900">Reports & Results</h3>
            </div>

            {selectedBooking.reports.length === 0 ? (
              <p className="text-[12px] text-gray-500 font-medium text-center py-4">
                Reports will appear here once the service is completed.
              </p>
            ) : (
              <div className="space-y-2.5">
                {selectedBooking.reports.map((report) => (
                  <div
                    key={report.id}
                    className="bg-white rounded-xl border border-gray-100 p-3 flex items-center justify-between gap-2.5 shadow-sm"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                        report.type === 'lab' ? 'bg-red-50 text-red-500' : 'bg-rose-50 text-rose-500'
                      }`}>
                        {report.type === 'lab' ? <FiFileText className="w-4 h-4" /> : <FiHeart className="w-4 h-4" />}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[12px] font-bold text-gray-900 truncate">{report.title}</p>
                        <p className="text-[10px] font-medium text-gray-500 mt-0.5">
                          {report.format} • {report.size}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => {
                          setToastMsg(`Downloading ${report.title}...`);
                          setTimeout(() => setToastMsg(''), 3000);
                        }}
                        title="Download"
                        className="w-8 h-8 rounded-full hover:bg-purple-50 text-[#5301ab] flex items-center justify-center transition-colors"
                      >
                        <FiDownload className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setPreviewReport(report)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#f5f3ff] hover:bg-[#5301ab] text-[#5301ab] hover:text-white border border-purple-200/60 text-[11px] font-bold transition-all"
                      >
                        <FiEye className="w-3.5 h-3.5" /> View
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Next Recommended Card */}
          <div className="rounded-2xl bg-gradient-to-r from-[#f3e8ff] via-[#f5f3ff] to-[#ede9fe] border border-purple-100 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-[#5301ab]">
                <FiStar className="w-4 h-4" />
                <h4 className="font-heading text-[13px] font-extrabold text-gray-900">Next Recommended</h4>
              </div>
              <p className="text-[11px] text-gray-600 font-medium leading-relaxed">
                {selectedBooking.recommendation}
              </p>
            </div>

            <button
              onClick={() => navigate('/user/sponsored-services')}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-purple-50 border border-[#5301ab]/30 text-[#5301ab] text-[11px] font-bold shadow-sm transition-all shrink-0"
            >
              <FiCalendar className="w-3.5 h-3.5" /> Book Follow-up
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserHistoryCom;