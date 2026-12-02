import { useState, useEffect } from 'react';
import type { FC, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiCalendar, FiCheckCircle, FiHeart, FiChevronRight, FiVideo,
  FiActivity, FiTruck, FiSun, FiShield, FiEye, FiFileText,
  FiBell, FiClock, FiArrowRight, FiCheck, FiPhoneCall
} from 'react-icons/fi';
import { TbDental } from 'react-icons/tb';

interface ServiceCard {
  id: string;
  title: string;
  description: string;
  tag: string;
  buttonText: string;
  path: string;
  image: string;
  icon: ReactNode;
  iconBg: string;
  iconColor: string;
  tagStyle: string;
  hoverBorder: string;
}

interface HealthReminder {
  id: number;
  title: string;
  dueText: string;
  completed: boolean;
  badgeStyle: string;
}

const UserDashboardCom: FC = () => {
  const navigate = useNavigate();
  const [userName, setUserName] = useState<string>('Arjun');
  const [userOrg, setUserOrg] = useState<string>('Zorocare Member');

  const [reminders, setReminders] = useState<HealthReminder[]>([
    {
      id: 1,
      title: 'Annual Health Checkup',
      dueText: 'Due in 15 days',
      completed: true,
      badgeStyle: 'bg-emerald-50 text-emerald-700 border-emerald-200/70'
    },
    {
      id: 2,
      title: 'Eye Checkup',
      dueText: 'Due in 30 days',
      completed: false,
      badgeStyle: 'bg-sky-50 text-sky-700 border-sky-200/70'
    },
    {
      id: 3,
      title: 'Dental Checkup',
      dueText: 'Due in 45 days',
      completed: false,
      badgeStyle: 'bg-purple-50 text-[#5301ab] border-purple-200/70'
    }
  ]);

  useEffect(() => {
    const storedUser = sessionStorage.getItem('user_data') || localStorage.getItem('user_data');
    if (storedUser) {
      try {
        const parsed = JSON.parse(storedUser);
        if (parsed.name) {
          setUserName(parsed.name.split(' ')[0]);
        }
        if (parsed.organization) {
          setUserOrg(parsed.organization);
        }
      } catch (err) {
        console.error('Failed to parse user data:', err);
      }
    }
  }, []);

  const toggleReminder = (id: number) => {
    setReminders((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item
      )
    );
  };

  const completedRemindersCount = reminders.filter((r) => r.completed).length;

  const serviceCards: ServiceCard[] = [
    {
      id: 'tele-consultation',
      title: 'Tele Consultation',
      description: 'Consult certified doctors online anytime, anywhere.',
      tag: '24/7 Live',
      buttonText: 'Book Now',
      path: '/user/services',
      image: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=600&q=80',
      icon: <FiVideo className="w-4 h-4" />,
      iconBg: 'bg-purple-50',
      iconColor: 'text-[#5301ab]',
      tagStyle: 'bg-white/95 text-[#5301ab]',
      hoverBorder: 'hover:border-[#5301ab]/40'
    },
    {
      id: 'lab-test',
      title: 'Book Lab Test',
      description: 'Diagnostic tests with free home sample collection.',
      tag: 'Home Pickup',
      buttonText: 'Book Test',
      path: '/user/services',
      image: 'https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=600&q=80',
      icon: <FiActivity className="w-4 h-4" />,
      iconBg: 'bg-blue-50',
      iconColor: 'text-blue-600',
      tagStyle: 'bg-white/95 text-blue-600',
      hoverBorder: 'hover:border-blue-300'
    },
    {
      id: 'ambulance',
      title: 'Ambulance Services',
      description: 'Rapid 24/7 emergency ambulance dispatch support.',
      tag: 'Emergency',
      buttonText: 'Get Help',
      path: '/user/services',
      image: 'https://images.unsplash.com/photo-1587745416684-47953f16f02f?auto=format&fit=crop&w=600&q=80',
      icon: <FiTruck className="w-4 h-4" />,
      iconBg: 'bg-red-50',
      iconColor: 'text-red-500',
      tagStyle: 'bg-red-500 text-white',
      hoverBorder: 'hover:border-red-300'
    },
    {
      id: 'wellness',
      title: 'Wellness Services',
      description: 'Preventive care, nutrition & fitness programs.',
      tag: 'Preventive',
      buttonText: 'Explore',
      path: '/user/services',
      image: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=600&q=80',
      icon: <FiSun className="w-4 h-4" />,
      iconBg: 'bg-emerald-50',
      iconColor: 'text-emerald-600',
      tagStyle: 'bg-white/95 text-emerald-700',
      hoverBorder: 'hover:border-emerald-300'
    },
    {
      id: 'care-programs',
      title: 'Care Programs',
      description: 'Personalized chronic & family care management.',
      tag: '2 Active',
      buttonText: 'View Plans',
      path: '/user/services',
      image: 'https://images.unsplash.com/photo-1576765608535-5f04d1e3f289?auto=format&fit=crop&w=600&q=80',
      icon: <FiShield className="w-4 h-4" />,
      iconBg: 'bg-amber-50',
      iconColor: 'text-amber-600',
      tagStyle: 'bg-white/95 text-amber-700',
      hoverBorder: 'hover:border-amber-300'
    },
    {
      id: 'dental-care',
      title: 'Dental Consultation',
      description: 'Routine checkups & expert dental treatments.',
      tag: 'Covered',
      buttonText: 'Book Dental',
      path: '/user/services',
      image: 'https://images.unsplash.com/photo-1606811841689-23dfddce3e95?auto=format&fit=crop&w=600&q=80',
      icon: <TbDental className="w-4 h-4" />,
      iconBg: 'bg-pink-50',
      iconColor: 'text-pink-600',
      tagStyle: 'bg-white/95 text-pink-600',
      hoverBorder: 'hover:border-pink-300'
    },
    {
      id: 'eye-care',
      title: 'Eye Consultation',
      description: 'Vision screening & specialist eye care clinics.',
      tag: 'Covered',
      buttonText: 'Book Eye Care',
      path: '/user/services',
      image: 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=600&q=80',
      icon: <FiEye className="w-4 h-4" />,
      iconBg: 'bg-sky-50',
      iconColor: 'text-sky-600',
      tagStyle: 'bg-white/95 text-sky-600',
      hoverBorder: 'hover:border-sky-300'
    },
    {
      id: 'reports',
      title: 'Health Reports',
      description: 'Access, download & share your medical records.',
      tag: 'Updated',
      buttonText: 'View Reports',
      path: '/user/history',
      image: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=600&q=80',
      icon: <FiFileText className="w-4 h-4" />,
      iconBg: 'bg-indigo-50',
      iconColor: 'text-indigo-600',
      tagStyle: 'bg-white/95 text-indigo-600',
      hoverBorder: 'hover:border-indigo-300'
    }
  ];

  const scoreMetrics = [
    { label: 'Consultations', status: 'On Track' },
    { label: 'Lab Tests', status: 'Up to Date' },
    { label: 'Wellness', status: 'Active' },
    { label: 'Care Plan', status: 'Active' }
  ];

  return (
    <div className="w-full space-y-7 pb-10 animate-in fade-in duration-500">
      {/* 1. HERO BANNER */}
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#5301ab] via-[#6610c7] to-[#3c007d] text-white p-6 sm:p-8 lg:p-9 shadow-[0_14px_38px_-12px_rgba(83,1,171,0.45)]">
        {/* Ambient Glow Accents */}
        <div className="pointer-events-none absolute -top-24 -right-20 w-80 h-80 rounded-full bg-[#fd5800]/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/4 w-72 h-72 rounded-full bg-purple-400/20 blur-3xl" />

        <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-6">
          {/* Greeting & Actions */}
          <div className="space-y-3 max-w-xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/15 text-[11px] font-bold tracking-wide">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>{userOrg} • Active Coverage</span>
            </div>

            <h1 className="font-heading text-2xl sm:text-3xl lg:text-[34px] font-extrabold tracking-tight leading-tight">
              Good Morning, {userName} 👋
            </h1>
            <p className="text-[14px] text-purple-100/90 font-medium leading-relaxed">
              Your one-stop platform for everyday healthcare, preventive checkups, and family wellness.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={() => navigate('/user/services')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#fd5800] hover:bg-[#e55000] text-white text-[13px] font-bold shadow-lg shadow-[#fd5800]/30 transition-all"
              >
                Book a Service <FiArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => navigate('/user/services', { state: { serviceId: 'ambulance' } })}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white text-[13px] font-semibold backdrop-blur-md transition-all"
              >
                <FiPhoneCall className="w-3.5 h-3.5 text-orange-300" />
                24/7 Emergency
              </button>
            </div>
          </div>

          {/* Right Glassmorphic Stats Card */}
          <div
            onClick={() => navigate('/user/history')}
            className="bg-white/10 backdrop-blur-xl rounded-2xl p-5 border border-white/15 w-full xl:w-auto xl:min-w-[390px] cursor-pointer hover:bg-white/15 transition-all group"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center">
                  <FiHeart className="w-4 h-4 text-orange-300" />
                </div>
                <span className="text-[13px] font-bold tracking-wide">Your Health at a Glance</span>
              </div>
              <FiChevronRight className="w-4 h-4 text-white/70 group-hover:translate-x-0.5 transition-transform" />
            </div>

            <div className="grid grid-cols-3 divide-x divide-white/15">
              <div className="pr-3">
                <p className="text-[11px] font-medium text-purple-200">Bookings</p>
                <p className="font-heading text-2xl font-extrabold mt-1 leading-none">12</p>
              </div>
              <div className="px-4">
                <p className="text-[11px] font-medium text-purple-200">Completed</p>
                <p className="font-heading text-2xl font-extrabold mt-1 leading-none">8</p>
              </div>
              <div className="pl-4">
                <p className="text-[11px] font-medium text-purple-200">Health Score</p>
                <p className="font-heading text-2xl font-extrabold text-emerald-300 mt-1 leading-none">82</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. BOOK A SERVICE SECTION (WITH POLISHED IMAGE CARDS) */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
          <div>
            <h2 className="font-heading text-xl sm:text-[22px] font-extrabold text-gray-900 tracking-tight">
              Book a Service
            </h2>
            <p className="text-[13px] text-gray-500 font-medium mt-0.5">
              Quick, easy, and reliable healthcare — just a few clicks away.
            </p>
          </div>
          <button
            onClick={() => navigate('/user/services')}
            className="inline-flex items-center gap-1 text-[13px] font-bold text-[#5301ab] hover:text-[#43008a] transition-colors self-start sm:self-auto"
          >
            View All Services <FiChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {serviceCards.map((service) => (
            <div
              key={service.id}
              onClick={() =>
                navigate(
                  service.path,
                  service.path === '/user/services' ? { state: { serviceId: service.id } } : undefined
                )
              }
              className={`bg-white rounded-3xl border border-gray-100 overflow-hidden flex flex-col justify-between shadow-[0_6px_24px_-12px_rgba(0,0,0,0.06)] hover:shadow-[0_16px_34px_-14px_rgba(83,1,171,0.18)] hover:-translate-y-1 transition-all duration-300 cursor-pointer group ${service.hoverBorder}`}
            >
              {/* Top Image Banner */}
              <div className="relative h-36 w-full overflow-hidden bg-gray-100">
                <img
                  src={service.image}
                  alt={service.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                {/* Subtle dark gradient for crisp badge contrast */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-black/5 to-transparent" />

                {/* Floating Tag Badge */}
                <span
                  className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-[10px] font-extrabold tracking-wide shadow-sm backdrop-blur-md ${service.tagStyle}`}
                >
                  {service.tag}
                </span>

                {/* Floating Category Icon */}
                <div
                  className={`absolute bottom-3 left-3 w-9 h-9 rounded-xl flex items-center justify-center shadow-md border border-white/80 ${service.iconBg} ${service.iconColor}`}
                >
                  {service.icon}
                </div>
              </div>

              {/* Card Body */}
              <div className="p-4 sm:p-5 flex flex-col flex-1 justify-between">
                <div>
                  <h3 className="font-heading text-[15px] font-extrabold text-gray-900 group-hover:text-[#5301ab] transition-colors leading-snug">
                    {service.title}
                  </h3>
                  <p className="text-[12px] text-gray-500 font-medium mt-1.5 leading-relaxed line-clamp-2">
                    {service.description}
                  </p>
                </div>

                <div className="pt-3.5 mt-4 border-t border-gray-100 flex items-center justify-between">
                  <span className="text-[12px] font-bold text-gray-800 group-hover:text-[#5301ab] transition-colors">
                    {service.buttonText}
                  </span>
                  <div className="w-7 h-7 rounded-full bg-gray-50 group-hover:bg-[#5301ab] text-gray-500 group-hover:text-white flex items-center justify-center transition-all">
                    <FiArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. BOTTOM 3-COLUMN WIDGETS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
        {/* Widget 1: Upcoming Booking */}
        <div className="bg-white rounded-3xl border border-gray-100 shadow-[0_6px_24px_-12px_rgba(0,0,0,0.05)] p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-purple-50 text-[#5301ab] flex items-center justify-center">
                <FiCalendar className="w-4 h-4" />
              </div>
              <h3 className="font-heading text-[15px] font-bold text-gray-900">Upcoming Booking</h3>
            </div>
            <button
              onClick={() => navigate('/user/history')}
              className="text-[12px] font-bold text-[#5301ab] hover:underline"
            >
              View All
            </button>
          </div>

          <div
            onClick={() => navigate('/user/history')}
            className="bg-gradient-to-br from-[#faf8ff] to-[#f3e8ff]/50 hover:from-[#f5f3ff] hover:to-[#ede9fe]/70 transition-colors rounded-2xl p-4 border border-purple-100/80 cursor-pointer space-y-4 flex-1 flex flex-col justify-between"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-[#5301ab] text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-sm">
                  PS
                </div>
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#5301ab] bg-white px-2 py-0.5 rounded-md shadow-xs">
                    <FiVideo className="w-3 h-3" /> Tele Consultation
                  </span>
                  <h4 className="text-[14px] font-bold text-gray-900 truncate mt-1">Dr. Priya Sharma</h4>
                  <p className="text-[12px] text-gray-500 font-medium truncate">General Physician</p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-purple-200/50 text-[12px]">
              <div className="flex items-center gap-3 text-gray-700 font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  <FiCalendar className="w-3.5 h-3.5 text-[#5301ab]" /> Thu, Oct 30
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <FiClock className="w-3.5 h-3.5 text-[#5301ab]" /> 11:30 AM
                </span>
              </div>
              <FiChevronRight className="w-4 h-4 text-[#5301ab]" />
            </div>
          </div>
        </div>

        {/* Widget 2: Health Reminders */}
        <div className="bg-white rounded-3xl border border-gray-100 shadow-[0_6px_24px_-12px_rgba(0,0,0,0.05)] p-6 flex flex-col">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-orange-50 text-[#fd5800] flex items-center justify-center">
                <FiBell className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-heading text-[15px] font-bold text-gray-900 leading-tight">Health Reminders</h3>
                <p className="text-[11px] font-medium text-gray-400">
                  {completedRemindersCount} of {reminders.length} completed
                </p>
              </div>
            </div>
            <button
              onClick={() => navigate('/user/history')}
              className="text-[12px] font-bold text-[#5301ab] hover:underline"
            >
              View All
            </button>
          </div>

          <div className="space-y-2.5 flex-1 flex flex-col justify-center">
            {reminders.map((reminder) => (
              <div
                key={reminder.id}
                onClick={() => toggleReminder(reminder.id)}
                className="p-3 rounded-2xl bg-gray-50/70 hover:bg-gray-50 border border-gray-100 flex items-center justify-between gap-3 cursor-pointer group transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-all ${
                      reminder.completed
                        ? 'bg-emerald-500 text-white'
                        : 'border-2 border-gray-300 bg-white group-hover:border-[#5301ab]'
                    }`}
                  >
                    {reminder.completed && <FiCheck className="w-3 h-3 stroke-[3]" />}
                  </div>
                  <span
                    className={`text-[13px] font-semibold truncate transition-colors ${
                      reminder.completed ? 'text-gray-400 line-through' : 'text-gray-800'
                    }`}
                  >
                    {reminder.title}
                  </span>
                </div>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap ${reminder.badgeStyle}`}>
                  {reminder.dueText}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Widget 3: My Health Score */}
        <div className="bg-white rounded-3xl border border-gray-100 shadow-[0_6px_24px_-12px_rgba(0,0,0,0.05)] p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <FiHeart className="w-4 h-4" />
              </div>
              <h3 className="font-heading text-[15px] font-bold text-gray-900">My Health Score</h3>
            </div>
            <button
              onClick={() => navigate('/user/smart-ring')}
              className="text-[12px] font-bold text-[#5301ab] hover:underline"
            >
              Details
            </button>
          </div>

          <div className="flex items-center justify-between gap-5 flex-1">
            {/* Circular Progress Gauge */}
            <div className="relative w-28 h-28 flex items-center justify-center shrink-0">
              <svg className="w-full h-full transform rotate-[135deg]" viewBox="0 0 36 36">
                <defs>
                  <linearGradient id="healthScoreGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#5301ab" />
                    <stop offset="100%" stopColor="#fd5800" />
                  </linearGradient>
                </defs>
                <path
                  className="text-gray-100"
                  strokeDasharray="75, 100"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  stroke="currentColor"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                <path
                  stroke="url(#healthScoreGrad)"
                  strokeDasharray="61.5, 100"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-heading text-[20px] font-extrabold text-gray-900 leading-none">
                  82
                </span>
                <span className="text-[10px] font-bold text-emerald-600 mt-1 uppercase tracking-wider">Good</span>
              </div>
            </div>

            {/* Score Breakdown */}
            <div className="flex-1 space-y-2.5">
              {scoreMetrics.map((metric) => (
                <div key={metric.label} className="flex items-center justify-between text-[12px] bg-gray-50/80 px-3 py-1.5 rounded-xl border border-gray-100">
                  <div className="flex items-center gap-2 min-w-0">
                    <FiCheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span className="font-bold text-gray-800 truncate">{metric.label}</span>
                  </div>
                  <span className="text-[11px] font-semibold text-gray-500 shrink-0 ml-2">{metric.status}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserDashboardCom;