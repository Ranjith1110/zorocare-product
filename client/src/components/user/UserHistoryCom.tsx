import { useState, useEffect, useMemo, useCallback } from 'react';
import type { FC, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiClock, FiCalendar, FiCheckCircle, FiXCircle, FiDownload,
  FiUser, FiVideo, FiEye, FiActivity, FiTruck, FiSun, FiShield,
  FiSliders, FiSearch, FiChevronRight, FiFileText, FiMapPin,
  FiCreditCard, FiBarChart2, FiHeart, FiStar, FiCheck, FiX,
  FiArrowRight, FiLoader, FiRefreshCw
} from 'react-icons/fi';
import { TbDental, TbFlask } from 'react-icons/tb';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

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
type BookingStatus = 'Confirmed' | 'Completed' | 'Cancelled';

interface DependentOption {
  id: number;
  name: string;
  relation: string;
}

interface ReportFile {
  id: string;
  title: string;
  format: string;
  size: string;
  type: 'lab' | 'summary';
}

interface HistoryBooking {
  dbId: number;
  id: string; // booking_code
  serviceId: string;
  title: string;
  category: Exclude<ServiceCategory, 'All Services' | 'Sponsored Services'>;
  date: string;
  time: string;
  dateTime: string;
  status: BookingStatus;
  location: string;
  member: string;
  plan: string;
  amount: string;
  paymentType: 'Paid' | 'Sponsored';
  paymentMethod: string;
  reports: ReportFile[];
  recommendation: string;
  createdAt: string;
}

const mapServiceToCategory = (
  serviceId: string,
  title: string
): Exclude<ServiceCategory, 'All Services' | 'Sponsored Services'> => {
  const key = `${serviceId} ${title}`.toLowerCase();
  if (key.includes('lab') || key.includes('test')) return 'Lab Test';
  if (key.includes('dental')) return 'Dental Care';
  if (key.includes('eye') || key.includes('vision')) return 'Eye Care';
  if (key.includes('ambulance')) return 'Ambulance';
  if (key.includes('checkup') || key.includes('executive')) return 'Health Checkup';
  if (key.includes('care') || key.includes('wellness') || key.includes('physio') || key.includes('mental')) {
    return 'Care Program';
  }
  return 'Tele Consultation';
};

const getDefaultRecommendation = (
  category: Exclude<ServiceCategory, 'All Services' | 'Sponsored Services'>
): string => {
  switch (category) {
    case 'Lab Test':
    case 'Health Checkup':
      return 'We recommend a routine preventive follow-up checkup in 6 months.';
    case 'Dental Care':
      return 'Routine dental checkups and cleaning are recommended every 6 months.';
    case 'Eye Care':
      return 'Annual vision screening is advised, especially for screen-heavy schedules.';
    case 'Tele Consultation':
      return 'Follow your doctor’s advice and book a follow-up consultation if symptoms persist.';
    default:
      return 'Stay consistent with your care plan and track your progress regularly.';
  }
};

const UserHistoryCom: FC = () => {
  const navigate = useNavigate();

  // Live Data State
  const [bookings, setBookings] = useState<HistoryBooking[]>([]);
  const [dependents, setDependents] = useState<DependentOption[]>([]);
  const [selfName, setSelfName] = useState<string>('Self');
  const [loading, setLoading] = useState<boolean>(true);
  const [apiError, setApiError] = useState<string>('');
  const [cancellingId, setCancellingId] = useState<number | null>(null);

  // Filter States
  const [selectedMember, setSelectedMember] = useState<string>('All Family Members');
  const [selectedCategory, setSelectedCategory] = useState<ServiceCategory>('All Services');
  const [dateRange, setDateRange] = useState<string>('All Time');
  const [statusTab, setStatusTab] = useState<StatusTab>('All History');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);

  // Preview Modal & Toast
  const [previewReport, setPreviewReport] = useState<ReportFile | null>(null);
  const [toastMsg, setToastMsg] = useState<string>('');

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3500);
  };

  const getToken = () =>
    sessionStorage.getItem('user_token') || localStorage.getItem('user_token') || '';

  useEffect(() => {
    const storedUser = sessionStorage.getItem('user_data') || localStorage.getItem('user_data');
    if (storedUser) {
      try {
        const parsed = JSON.parse(storedUser);
        if (parsed.name) setSelfName(parsed.name);
      } catch {
        // ignore parse errors
      }
    }
  }, []);

  const fetchHistoryAndDependents = useCallback(async () => {
    setLoading(true);
    setApiError('');
    try {
      const token = getToken();
      const headers = { Authorization: `Bearer ${token}` };

      const [bookingsRes, dependentsRes] = await Promise.all([
        fetch(`${API_URL}/api/user/bookings`, { headers }),
        fetch(`${API_URL}/api/user/dependents`, { headers })
      ]);

      const bookingsJson = await bookingsRes.json();
      if (!bookingsRes.ok || !bookingsJson.success) {
        throw new Error(bookingsJson.message || 'Failed to load service history.');
      }

      const mappedBookings: HistoryBooking[] = (bookingsJson.data || []).map((row: any) => {
        const category = mapServiceToCategory(row.service_id || '', row.service_title || '');
        const paymentType: 'Paid' | 'Sponsored' =
          row.payment_type === 'Sponsored' ? 'Sponsored' : 'Paid';
        const amountNum = Number(row.amount) || 0;

        return {
          dbId: row.id,
          id: row.booking_code || `ZC-${row.id}`,
          serviceId: row.service_id || '',
          title: row.service_title || 'Healthcare Service',
          category,
          date: row.booking_date || '—',
          time: row.booking_time || '—',
          dateTime: `${row.booking_date || '—'}${row.booking_time ? `, ${row.booking_time}` : ''}`,
          status: (row.status as BookingStatus) || 'Confirmed',
          location: row.mode || 'Online (Video Call)',
          member: row.patient_name || 'Self',
          plan: row.speciality || row.consultation_type || row.service_title || 'Standard',
          amount: paymentType === 'Sponsored' ? '₹0' : `₹${amountNum.toLocaleString('en-IN')}`,
          paymentType,
          paymentMethod: row.payment_method || (paymentType === 'Sponsored' ? 'Insurance Sponsored' : 'UPI'),
          reports: [],
          recommendation: getDefaultRecommendation(category),
          createdAt: row.created_at || new Date().toISOString()
        };
      });

      setBookings(mappedBookings);
      setSelectedBookingId((prev) => {
        if (prev && mappedBookings.some((b) => b.id === prev)) return prev;
        return mappedBookings.length > 0 ? mappedBookings[0].id : null;
      });

      // Populate dependents list from /api/user/dependents
      if (dependentsRes.ok) {
        const dependentsJson = await dependentsRes.json();
        if (dependentsJson.success && Array.isArray(dependentsJson.data)) {
          const mappedDeps: DependentOption[] = dependentsJson.data.map((d: any) => ({
            id: d.id,
            name: d.name,
            relation: d.relation
          }));
          setDependents(mappedDeps);
        }
      }
    } catch (err: any) {
      setApiError(err.message || 'Unable to fetch booking history.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHistoryAndDependents();
  }, [fetchHistoryAndDependents]);

  const handleCancelBooking = async (booking: HistoryBooking) => {
    if (!window.confirm(`Cancel booking ${booking.id} (${booking.title})?`)) return;

    setCancellingId(booking.dbId);
    try {
      const response = await fetch(`${API_URL}/api/user/bookings/${booking.dbId}/cancel`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${getToken()}`
        }
      });

      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Failed to cancel booking.');
      }

      setBookings((prev) =>
        prev.map((b) => (b.dbId === booking.dbId ? { ...b, status: 'Cancelled' } : b))
      );
      showToast(`Booking ${booking.id} has been cancelled.`);
    } catch (err: any) {
      setApiError(err.message || 'Unable to cancel booking.');
    } finally {
      setCancellingId(null);
    }
  };

  // Dynamic Member Options: All + Self + Fetched Dependents + any booking patient names
  const memberOptions = useMemo(() => {
    const options: { label: string; value: string }[] = [
      { label: 'All Family Members', value: 'All Family Members' },
      { label: selfName === 'Self' ? 'Self' : `${selfName} (Self)`, value: selfName }
    ];

    const seen = new Set<string>([selfName.toLowerCase()]);

    dependents.forEach((dep) => {
      const key = dep.name.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        options.push({
          label: `${dep.name} (${dep.relation})`,
          value: dep.name
        });
      }
    });

    bookings.forEach((b) => {
      const key = b.member.toLowerCase();
      if (b.member && !seen.has(key) && key !== 'self') {
        seen.add(key);
        options.push({ label: b.member, value: b.member });
      }
    });

    return options;
  }, [selfName, dependents, bookings]);

  // Dynamic Summary KPIs
  const kpiStats = useMemo(() => {
    const total = bookings.length;
    const completed = bookings.filter((b) => b.status === 'Completed').length;
    const upcoming = bookings.filter((b) => b.status === 'Confirmed').length;
    const cancelled = bookings.filter((b) => b.status === 'Cancelled').length;
    return { total, completed, upcoming, cancelled };
  }, [bookings]);

  // Dynamic Category Counts
  const categories: { name: ServiceCategory; count: number; icon: ReactNode; color: string }[] = useMemo(() => {
    const countByCat = (cat: ServiceCategory) => {
      if (cat === 'All Services') return bookings.length;
      if (cat === 'Sponsored Services') return bookings.filter((b) => b.paymentType === 'Sponsored').length;
      return bookings.filter((b) => b.category === cat).length;
    };

    return [
      { name: 'All Services', count: countByCat('All Services'), icon: <FiCheckCircle className="w-4 h-4" />, color: 'text-[#5301ab]' },
      { name: 'Tele Consultation', count: countByCat('Tele Consultation'), icon: <FiVideo className="w-4 h-4" />, color: 'text-[#6d28d9]' },
      { name: 'Lab Test', count: countByCat('Lab Test'), icon: <TbFlask className="w-4 h-4" />, color: 'text-blue-600' },
      { name: 'Dental Care', count: countByCat('Dental Care'), icon: <TbDental className="w-4 h-4" />, color: 'text-pink-600' },
      { name: 'Eye Care', count: countByCat('Eye Care'), icon: <FiEye className="w-4 h-4" />, color: 'text-sky-600' },
      { name: 'Health Checkup', count: countByCat('Health Checkup'), icon: <FiActivity className="w-4 h-4" />, color: 'text-orange-500' },
      { name: 'Ambulance', count: countByCat('Ambulance'), icon: <FiTruck className="w-4 h-4" />, color: 'text-red-500' },
      { name: 'Care Program', count: countByCat('Care Program'), icon: <FiSun className="w-4 h-4" />, color: 'text-emerald-600' },
      { name: 'Sponsored Services', count: countByCat('Sponsored Services'), icon: <FiShield className="w-4 h-4" />, color: 'text-gray-500' }
    ];
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    const now = Date.now();
    const dayMs = 1000 * 60 * 60 * 24;

    return bookings.filter((item) => {
      if (selectedMember !== 'All Family Members') {
        const selectedLower = selectedMember.toLowerCase();
        const itemMemberLower = item.member.toLowerCase();
        const isSelfMatch =
          selectedLower === selfName.toLowerCase() &&
          (itemMemberLower === 'self' || itemMemberLower === selfName.toLowerCase());

        if (!isSelfMatch && !itemMemberLower.includes(selectedLower)) {
          return false;
        }
      }

      if (selectedCategory !== 'All Services') {
        if (selectedCategory === 'Sponsored Services') {
          if (item.paymentType !== 'Sponsored') return false;
        } else if (item.category !== selectedCategory) {
          return false;
        }
      }

      if (statusTab !== 'All History') {
        if (statusTab === 'Completed' && item.status !== 'Completed') return false;
        if (statusTab === 'Upcoming' && item.status !== 'Confirmed') return false;
        if (statusTab === 'Cancelled' && item.status !== 'Cancelled') return false;
      }

      if (dateRange !== 'All Time' && item.createdAt) {
        const diffDays = (now - new Date(item.createdAt).getTime()) / dayMs;
        if (dateRange === 'Last 30 Days' && diffDays > 30) return false;
        if (dateRange === 'Last 3 Months' && diffDays > 90) return false;
        if (dateRange === 'Last 6 Months' && diffDays > 180) return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          item.title.toLowerCase().includes(q) ||
          item.id.toLowerCase().includes(q) ||
          item.location.toLowerCase().includes(q) ||
          item.member.toLowerCase().includes(q);
        if (!match) return false;
      }

      return true;
    });
  }, [bookings, selectedMember, selfName, selectedCategory, statusTab, dateRange, searchQuery]);

  const selectedBooking =
    filteredBookings.find((b) => b.id === selectedBookingId) ||
    filteredBookings[0] ||
    null;

  const getCategoryVisual = (category: HistoryBooking['category']) => {
    switch (category) {
      case 'Lab Test':
        return { icon: <TbFlask className="w-5 h-5" />, bg: 'bg-blue-50 text-blue-600' };
      case 'Tele Consultation':
        return { icon: <FiVideo className="w-5 h-5" />, bg: 'bg-purple-50 text-[#5301ab]' };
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
        return 'bg-emerald-50 text-emerald-700 border-emerald-200/70';
      case 'Confirmed':
        return 'bg-purple-50 text-[#5301ab] border-purple-200/70';
      case 'Cancelled':
        return 'bg-red-50 text-red-600 border-red-200/70';
    }
  };

  const handleDownloadHistoryCsv = () => {
    if (filteredBookings.length === 0) {
      showToast('No bookings available to export.');
      return;
    }

    const headers = ['Booking ID', 'Service', 'Category', 'Date', 'Time', 'Status', 'Member', 'Payment Type', 'Amount'];
    const rows = filteredBookings.map((b) => [
      b.id,
      `"${b.title}"`,
      b.category,
      `"${b.date}"`,
      `"${b.time}"`,
      b.status,
      `"${b.member}"`,
      b.paymentType,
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
    showToast('Service history exported as CSV.');
  };

  const handleResetFilters = () => {
    setSelectedMember('All Family Members');
    setSelectedCategory('All Services');
    setDateRange('All Time');
    setStatusTab('All History');
    setSearchQuery('');
  };

  const handleBookFollowUp = () => {
    navigate('/user/services', {
      state: selectedBooking
        ? { followUpServiceId: selectedBooking.serviceId, followUpTitle: selectedBooking.title }
        : undefined
    });
  };

  const selectedVisual = selectedBooking ? getCategoryVisual(selectedBooking.category) : null;

  return (
    <div className="w-full space-y-7 pb-10 animate-in fade-in duration-500">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-5 py-3.5 rounded-2xl flex items-center justify-between shadow-sm animate-in slide-in-from-top-4 duration-300">
          <div className="flex items-center gap-3 text-[13px] font-bold">
            <FiCheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{toastMsg}</span>
          </div>
          <button onClick={() => setToastMsg('')} className="text-emerald-600 hover:text-emerald-800">
            <FiX className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Report Preview Modal */}
      {previewReport && selectedBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl border border-gray-100 relative space-y-5 animate-in zoom-in-95 duration-200">
            <button
              onClick={() => setPreviewReport(null)}
              className="absolute top-5 right-5 p-2 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
            >
              <FiX className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-purple-100 text-[#5301ab] flex items-center justify-center shrink-0">
                <FiFileText className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="font-heading text-[16px] font-bold text-gray-900 truncate">{previewReport.title}</h3>
                <p className="text-[12px] text-gray-500 font-medium">
                  {previewReport.format} • {previewReport.size}
                </p>
              </div>
            </div>
            <div className="bg-gradient-to-br from-[#faf8ff] to-[#f3e8ff]/50 rounded-2xl border border-dashed border-purple-200 p-8 text-center space-y-2">
              <FiFileText className="w-10 h-10 text-[#5301ab]/70 mx-auto" />
              <p className="text-[13px] font-bold text-gray-900">Verified Medical Document</p>
              <p className="text-[11px] text-gray-500 font-medium">
                Booking ID: {selectedBooking.id} • {selectedBooking.member}
              </p>
            </div>
            <div className="flex justify-end gap-2.5">
              <button
                onClick={() => setPreviewReport(null)}
                className="px-4 py-2.5 rounded-xl text-[12px] font-bold text-gray-600 hover:bg-gray-100"
              >
                Close
              </button>
              <button
                onClick={() => {
                  showToast(`Downloading ${previewReport.title}...`);
                  setPreviewReport(null);
                }}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#5301ab] hover:bg-[#43008a] text-white text-[12px] font-bold shadow-md shadow-[#5301ab]/20 transition-all"
              >
                <FiDownload className="w-3.5 h-3.5" /> Download PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          1. PREMIUM HERO BANNER (LIVE STATS OVERVIEW)
         ========================================================= */}
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#5301ab] via-[#6610c7] to-[#3c007d] text-white p-6 sm:p-8 lg:p-9 shadow-[0_14px_38px_-12px_rgba(83,1,171,0.45)]">
        <div className="pointer-events-none absolute -top-24 -right-20 w-80 h-80 rounded-full bg-[#fd5800]/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/4 w-72 h-72 rounded-full bg-purple-400/20 blur-3xl" />

        <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-6">
          <div className="space-y-3 max-w-xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/15 text-[11px] font-bold tracking-wide">
              <FiClock className="w-3.5 h-3.5 text-orange-300" />
              <span>Medical Archive • Live Bookings & Reports</span>
            </div>

            <h1 className="font-heading text-2xl sm:text-3xl lg:text-[34px] font-extrabold tracking-tight leading-tight">
              Service History
            </h1>
            <p className="text-[14px] text-purple-100/90 font-medium leading-relaxed">
              Track all your past and ongoing consultations, diagnostic lab tests, and verified health reports in one place.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={handleDownloadHistoryCsv}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#fd5800] hover:bg-[#e55000] text-white text-[13px] font-bold shadow-lg shadow-[#fd5800]/30 transition-all"
              >
                <FiDownload className="w-4 h-4" /> Export History (CSV)
              </button>
              <button
                onClick={() => navigate('/user/services')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white text-[13px] font-semibold backdrop-blur-md transition-all"
              >
                Book New Service <FiArrowRight className="w-3.5 h-3.5 text-orange-300" />
              </button>
            </div>
          </div>

          {/* Right Glassmorphic 4-Stat Summary Card */}
          <div className="bg-white/10 backdrop-blur-xl rounded-2xl p-5 border border-white/15 w-full xl:w-auto xl:min-w-[430px]">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center">
                  <FiCalendar className="w-4 h-4 text-orange-300" />
                </div>
                <span className="text-[13px] font-bold tracking-wide">Activity Summary</span>
              </div>
              <button
                type="button"
                onClick={fetchHistoryAndDependents}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-400/20 hover:bg-emerald-400/30 text-emerald-300 text-[10px] font-bold transition-colors"
              >
                <FiRefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} /> Refresh
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-0 sm:divide-x divide-white/15">
              <div className="sm:pr-4">
                <p className="text-[11px] font-medium text-purple-200">Total</p>
                <p className="font-heading text-2xl font-extrabold mt-1 leading-none">{kpiStats.total}</p>
              </div>
              <div className="sm:px-4">
                <p className="text-[11px] font-medium text-purple-200">Completed</p>
                <p className="font-heading text-2xl font-extrabold text-emerald-300 mt-1 leading-none">{kpiStats.completed}</p>
              </div>
              <div className="sm:px-4">
                <p className="text-[11px] font-medium text-purple-200">Upcoming</p>
                <p className="font-heading text-2xl font-extrabold text-orange-300 mt-1 leading-none">{kpiStats.upcoming}</p>
              </div>
              <div className="sm:pl-4">
                <p className="text-[11px] font-medium text-purple-200">Cancelled</p>
                <p className="font-heading text-2xl font-extrabold text-rose-300 mt-1 leading-none">{kpiStats.cancelled}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* API Error Banner */}
      {apiError && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-5 py-3.5 rounded-2xl text-[13px] font-semibold flex items-center justify-between">
          <span>{apiError}</span>
          <button onClick={fetchHistoryAndDependents} className="underline font-bold">Retry</button>
        </div>
      )}

      {/* =========================================================
          2. MAIN WORKSPACE (LOADING / EMPTY / 3-COLUMN LIVE VIEW)
         ========================================================= */}
      {loading ? (
        <div className="bg-white rounded-[2rem] border border-gray-100 p-14 flex flex-col items-center justify-center gap-3 shadow-xs">
          <FiLoader className="w-7 h-7 text-[#5301ab] animate-spin" />
          <p className="text-[13px] font-semibold text-gray-500">Loading your service history...</p>
        </div>
      ) : bookings.length === 0 ? (
        <div className="bg-white rounded-[2rem] border border-gray-100 shadow-[0_6px_24px_-12px_rgba(0,0,0,0.06)] p-12 text-center space-y-4">
          <div className="w-16 h-16 rounded-3xl bg-purple-50 text-[#5301ab] flex items-center justify-center mx-auto">
            <FiCalendar className="w-8 h-8" />
          </div>
          <div className="max-w-md mx-auto space-y-1.5">
            <h2 className="font-heading text-xl font-extrabold text-gray-900">No Service Bookings Yet</h2>
            <p className="text-[13px] text-gray-500 font-medium">
              Once you book a consultation, lab test, dental, or eye care service, your complete booking history and reports will appear here.
            </p>
          </div>
          <button
            onClick={() => navigate('/user/services')}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#5301ab] hover:bg-[#43008a] text-white text-[13px] font-bold shadow-md shadow-[#5301ab]/20 transition-all"
          >
            Explore & Book Services <FiArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* LEFT SIDEBAR: FILTERS (col-span-3) */}
          <div className="xl:col-span-3 bg-white rounded-[2rem] border border-gray-100 shadow-[0_6px_24px_-12px_rgba(0,0,0,0.06)] p-5 space-y-5">
            {/* View History For (Populated from /api/user/dependents) */}
            <div className="space-y-2">
              <label className="text-[12px] font-extrabold uppercase tracking-wider text-gray-400 block px-1">
                View History For
              </label>
              <div className="relative flex items-center">
                <FiUser className="w-4 h-4 text-[#5301ab] absolute left-3.5 pointer-events-none" />
                <select
                  value={selectedMember}
                  onChange={(e) => setSelectedMember(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 focus:border-[#5301ab] text-[13px] font-bold text-gray-800 bg-gray-50/60 outline-none cursor-pointer transition-all"
                >
                  {memberOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Service Category */}
            <div className="space-y-2 pt-3 border-t border-gray-100">
              <p className="text-[12px] font-extrabold uppercase tracking-wider text-gray-400 px-1">
                Service Category
              </p>
              <div className="space-y-1">
                {categories.map((cat) => {
                  const isActive = selectedCategory === cat.name;
                  return (
                    <button
                      key={cat.name}
                      onClick={() => setSelectedCategory(cat.name)}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[12px] font-bold border transition-all ${
                        isActive
                          ? 'bg-gradient-to-r from-[#f5f3ff] to-[#faf8ff] border-[#5301ab]/35 text-[#5301ab] shadow-xs'
                          : 'bg-white border-transparent text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <span className={isActive ? 'text-[#5301ab]' : cat.color}>{cat.icon}</span>
                        <span className="truncate">{cat.name}</span>
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          isActive ? 'bg-[#5301ab] text-white' : 'bg-gray-100 text-gray-500'
                        }`}
                      >
                        {cat.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Date Range */}
            <div className="space-y-2 pt-3 border-t border-gray-100">
              <label className="text-[12px] font-extrabold uppercase tracking-wider text-gray-400 block px-1">
                Date Range
              </label>
              <div className="relative flex items-center">
                <FiCalendar className="w-4 h-4 text-[#5301ab] absolute left-3.5 pointer-events-none" />
                <select
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 focus:border-[#5301ab] text-[13px] font-bold text-gray-800 bg-gray-50/60 outline-none cursor-pointer transition-all"
                >
                  <option value="All Time">All Time</option>
                  <option value="Last 6 Months">Last 6 Months</option>
                  <option value="Last 3 Months">Last 3 Months</option>
                  <option value="Last 30 Days">Last 30 Days</option>
                </select>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <button
                onClick={handleResetFilters}
                className="w-full py-2.5 px-4 rounded-full bg-purple-50 hover:bg-[#5301ab] text-[#5301ab] hover:text-white text-[12px] font-bold inline-flex items-center justify-center gap-2 transition-all"
              >
                <FiSliders className="w-3.5 h-3.5" /> Reset All Filters
              </button>
            </div>
          </div>

          {/* MIDDLE COLUMN: BOOKING LIST (col-span-5) */}
          <div className="xl:col-span-5 bg-white rounded-[2rem] border border-gray-100 shadow-[0_6px_24px_-12px_rgba(0,0,0,0.06)] p-5 space-y-4">
            <div className="flex flex-col gap-3.5">
              <div className="flex flex-wrap items-center gap-1.5 bg-gray-50/80 p-1.5 rounded-2xl border border-gray-100">
                {(['All History', 'Completed', 'Upcoming', 'Cancelled'] as StatusTab[]).map((tab) => {
                  const isActive = statusTab === tab;
                  return (
                    <button
                      key={tab}
                      onClick={() => setStatusTab(tab)}
                      className={`flex-1 px-3 py-2 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all ${
                        isActive
                          ? 'bg-[#5301ab] text-white shadow-sm'
                          : 'text-gray-600 hover:text-gray-900 hover:bg-white'
                      }`}
                    >
                      {tab}
                    </button>
                  );
                })}
              </div>

              <div className="relative flex items-center">
                <FiSearch className="w-4 h-4 text-gray-400 absolute left-4 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by Service, Member or Booking ID..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-full border border-gray-200 focus:border-[#5301ab] bg-gray-50/50 focus:bg-white text-[12px] font-medium text-gray-800 placeholder-gray-400 outline-none transition-all"
                />
              </div>
            </div>

            <div className="space-y-2.5">
              {filteredBookings.length === 0 ? (
                <div className="text-center py-14 bg-gray-50/70 rounded-2xl border border-dashed border-gray-200 space-y-2">
                  <FiXCircle className="w-7 h-7 text-gray-300 mx-auto" />
                  <p className="text-[13px] font-bold text-gray-600">No service records match your filters.</p>
                  <button
                    onClick={handleResetFilters}
                    className="text-[12px] font-bold text-[#5301ab] hover:underline"
                  >
                    Clear filters
                  </button>
                </div>
              ) : (
                filteredBookings.map((item) => {
                  const visual = getCategoryVisual(item.category);
                  const isSelected = selectedBooking?.id === item.id;

                  return (
                    <button
                      key={item.id}
                      onClick={() => setSelectedBookingId(item.id)}
                      className={`w-full text-left p-4 rounded-2xl border flex items-center justify-between gap-3 transition-all group ${
                        isSelected
                          ? 'bg-gradient-to-r from-[#f5f3ff] to-[#faf8ff] border-[#5301ab]/45 shadow-sm'
                          : 'bg-white border-gray-100 hover:bg-gray-50/80 hover:border-gray-200'
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${visual.bg}`}>
                          {visual.icon}
                        </div>
                        <div className="min-w-0">
                          <p className={`text-[13px] font-extrabold truncate transition-colors ${isSelected ? 'text-[#5301ab]' : 'text-gray-900 group-hover:text-[#5301ab]'}`}>
                            {item.title}
                          </p>
                          <div className="flex items-center gap-2 mt-1 text-[11px] font-medium text-gray-500">
                            <span className="font-mono font-semibold text-gray-600">{item.id}</span>
                            <span className="text-gray-300">•</span>
                            <span>{item.date}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${getStatusBadge(item.status)}`}>
                          {item.status}
                        </span>
                        <FiChevronRight
                          className={`w-4 h-4 transition-transform ${
                            isSelected ? 'text-[#5301ab] translate-x-0.5' : 'text-gray-400 group-hover:translate-x-0.5'
                          }`}
                        />
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* RIGHT COLUMN: BOOKING DETAILS & REPORTS (col-span-4) */}
          {selectedBooking && selectedVisual && (
            <div className="xl:col-span-4 bg-white rounded-[2rem] border border-gray-100 shadow-[0_6px_24px_-12px_rgba(0,0,0,0.06)] overflow-hidden">
              <div className="h-1.5 w-full bg-gradient-to-r from-[#5301ab] to-[#fd5800]" />

              <div className="p-6 space-y-5">
                {/* Selected Booking Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${selectedVisual.bg}`}>
                      {selectedVisual.icon}
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-heading text-[16px] font-extrabold text-gray-900 leading-snug truncate">
                        {selectedBooking.title}
                      </h2>
                      <p className="text-[12px] font-mono font-semibold text-gray-500 mt-0.5">
                        ID: {selectedBooking.id}
                      </p>
                    </div>
                  </div>

                  <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold border shrink-0 ${getStatusBadge(selectedBooking.status)}`}>
                    {selectedBooking.status === 'Completed' && <FiCheck className="w-3 h-3 stroke-[3]" />}
                    {selectedBooking.status}
                  </span>
                </div>

                {/* Booking Details Inner Card */}
                <div className="rounded-2xl border border-gray-100 bg-gray-50/70 p-4 space-y-3.5">
                  <div className="flex items-center gap-2 pb-2.5 border-b border-gray-200/70">
                    <FiFileText className="w-4 h-4 text-[#5301ab]" />
                    <h3 className="font-heading text-[14px] font-extrabold text-gray-900">Booking Details</h3>
                  </div>

                  <div className="space-y-3 text-[12px]">
                    <div className="grid grid-cols-12 gap-2 items-start">
                      <span className="col-span-5 flex items-center gap-2 text-gray-500 font-semibold">
                        <FiCalendar className="w-3.5 h-3.5 text-[#5301ab] shrink-0" /> Date
                      </span>
                      <span className="col-span-7 font-bold text-gray-900">{selectedBooking.dateTime}</span>
                    </div>

                    <div className="grid grid-cols-12 gap-2 items-start">
                      <span className="col-span-5 flex items-center gap-2 text-gray-500 font-semibold">
                        <FiMapPin className="w-3.5 h-3.5 text-[#5301ab] shrink-0" /> Mode
                      </span>
                      <span className="col-span-7 font-bold text-gray-900 leading-snug">{selectedBooking.location}</span>
                    </div>

                    <div className="grid grid-cols-12 gap-2 items-start">
                      <span className="col-span-5 flex items-center gap-2 text-gray-500 font-semibold">
                        <FiUser className="w-3.5 h-3.5 text-[#5301ab] shrink-0" /> Member
                      </span>
                      <span className="col-span-7 font-bold text-gray-900">{selectedBooking.member}</span>
                    </div>

                    <div className="grid grid-cols-12 gap-2 items-start">
                      <span className="col-span-5 flex items-center gap-2 text-gray-500 font-semibold">
                        <FiFileText className="w-3.5 h-3.5 text-[#5301ab] shrink-0" /> Type
                      </span>
                      <span className="col-span-7 font-bold text-gray-900 leading-snug">{selectedBooking.plan}</span>
                    </div>

                    <div className="grid grid-cols-12 gap-2 items-center">
                      <span className="col-span-5 flex items-center gap-2 text-gray-500 font-semibold">
                        <FiCreditCard className="w-3.5 h-3.5 text-[#5301ab] shrink-0" /> Payment
                      </span>
                      <div className="col-span-7 flex flex-wrap items-center gap-1.5 font-extrabold text-gray-900">
                        <span>{selectedBooking.amount}</span>
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/60 text-[10px] font-bold">
                          {selectedBooking.paymentType}
                        </span>
                      </div>
                    </div>
                  </div>

                  {selectedBooking.status === 'Confirmed' && (
                    <div className="pt-3 border-t border-gray-200/70">
                      <button
                        type="button"
                        disabled={cancellingId === selectedBooking.dbId}
                        onClick={() => handleCancelBooking(selectedBooking)}
                        className="w-full py-2 px-3 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 text-[12px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60"
                      >
                        {cancellingId === selectedBooking.dbId ? (
                          <>
                            <FiLoader className="w-3.5 h-3.5 animate-spin" /> Cancelling...
                          </>
                        ) : (
                          <>
                            <FiXCircle className="w-3.5 h-3.5" /> Cancel Booking
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>

                {/* Reports & Results Inner Card */}
                <div className="rounded-2xl border border-gray-100 bg-gray-50/70 p-4 space-y-3">
                  <div className="flex items-center justify-between pb-2.5 border-b border-gray-200/70">
                    <div className="flex items-center gap-2">
                      <FiBarChart2 className="w-4 h-4 text-[#5301ab]" />
                      <h3 className="font-heading text-[14px] font-extrabold text-gray-900">Reports & Results</h3>
                    </div>
                    <span className="text-[10px] font-bold text-gray-500 bg-white px-2 py-0.5 rounded-full border border-gray-100">
                      {selectedBooking.reports.length} Files
                    </span>
                  </div>

                  {selectedBooking.reports.length === 0 ? (
                    <p className="text-[12px] text-gray-500 font-medium text-center py-5">
                      Reports will appear here once uploaded by the provider.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {selectedBooking.reports.map((report) => (
                        <div
                          key={report.id}
                          className="bg-white rounded-2xl border border-gray-100 p-3 flex items-center justify-between gap-2.5 shadow-xs hover:border-purple-100 transition-colors"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                                report.type === 'lab' ? 'bg-red-50 text-red-500' : 'bg-rose-50 text-rose-500'
                              }`}
                            >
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
                              onClick={() => showToast(`Downloading ${report.title}...`)}
                              title="Download"
                              className="w-8 h-8 rounded-full hover:bg-purple-50 text-[#5301ab] flex items-center justify-center transition-colors"
                            >
                              <FiDownload className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setPreviewReport(report)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-purple-50 hover:bg-[#5301ab] text-[#5301ab] hover:text-white text-[11px] font-bold transition-all"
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
                <div className="rounded-2xl bg-gradient-to-br from-[#faf8ff] to-[#f3e8ff]/70 border border-purple-100 p-4 space-y-3">
                  <div className="flex items-center gap-2 text-[#5301ab]">
                    <div className="w-7 h-7 rounded-lg bg-white shadow-xs flex items-center justify-center">
                      <FiStar className="w-3.5 h-3.5 text-[#fd5800]" />
                    </div>
                    <h4 className="font-heading text-[13px] font-extrabold text-gray-900">Next Recommended</h4>
                  </div>
                  <p className="text-[12px] text-gray-600 font-medium leading-relaxed">
                    {selectedBooking.recommendation}
                  </p>
                  <button
                    onClick={handleBookFollowUp}
                    className="w-full py-2.5 px-4 rounded-full bg-[#5301ab] hover:bg-[#43008a] text-white text-[12px] font-bold inline-flex items-center justify-center gap-1.5 shadow-sm shadow-[#5301ab]/20 transition-all"
                  >
                    <FiCalendar className="w-3.5 h-3.5" /> Book Follow-up
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default UserHistoryCom;