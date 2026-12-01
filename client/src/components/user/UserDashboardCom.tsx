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
  icon: ReactNode;
  iconBg: string;
  iconColor: string;
  tagBg: string;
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
      badgeStyle: 'bg-emerald-50 text-emerald-700 border-emerald-200/60'
    },
    {
      id: 2,
      title: 'Eye Checkup',
      dueText: 'Due in 30 days',
      completed: false,
      badgeStyle: 'bg-sky-50 text-sky-700 border-sky-200/60'
    },
    {
      id: 3,
      title: 'Dental Checkup',
      dueText: 'Due in 45 days',
      completed: false,
      badgeStyle: 'bg-purple-50 text-[#5301ab] border-purple-200/60'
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
      path: '/user/sponsored-services',
      icon: <FiVideo className="w-5 h-5" />,
      iconBg: 'bg-purple-50',
      iconColor: 'text-[#5301ab]',
      tagBg: 'bg-purple-50 text-[#5301ab]',
      hoverBorder: 'hover:border-[#5301ab]/40'
    },
    {
      id: 'lab-test',
      title: 'Book Lab Test',
      description: 'Diagnostic tests with free home sample collection.',
      tag: 'Home Pickup',
      buttonText: 'Book Test',
      path: '/user/sponsored-services',
      icon: <FiActivity className="w-5 h-5" />,
      iconBg: 'bg-blue-50',
      iconColor: 'text-blue-600',
      tagBg: 'bg-blue-50 text-blue-600',
      hoverBorder: 'hover:border-blue-300'
    },
    {
      id: 'ambulance',
      title: 'Ambulance Services',
      description: 'Rapid 24/7 emergency ambulance dispatch support.',
      tag: 'Emergency',
      buttonText: 'Get Help',
      path: '/user/sponsored-services',
      icon: <FiTruck className="w-5 h-5" />,
      iconBg: 'bg-red-50',
      iconColor: 'text-red-500',
      tagBg: 'bg-red-50 text-red-600',
      hoverBorder: 'hover:border-red-300'
    },
    {
      id: 'wellness',
      title: 'Wellness Services',
      description: 'Preventive care, nutrition & fitness programs.',
      tag: 'Preventive',
      buttonText: 'Explore',
      path: '/user/sponsored-services',
      icon: <FiSun className="w-5 h-5" />,
      iconBg: 'bg-emerald-50',
      iconColor: 'text-emerald-600',
      tagBg: 'bg-emerald-50 text-emerald-700',
      hoverBorder: 'hover:border-emerald-300'
    },
    {
      id: 'care-programs',
      title: 'Care Programs',
      description: 'Personalized chronic & family care management.',
      tag: '2 Active',
      buttonText: 'View Plans',
      path: '/user/sponsored-services',
      icon: <FiShield className="w-5 h-5" />,
      iconBg: 'bg-amber-50',
      iconColor: 'text-amber-600',
      tagBg: 'bg-amber-50 text-amber-700',
      hoverBorder: 'hover:border-amber-300'
    },
    {
      id: 'dental',
      title: 'Dental Consultation',
      description: 'Routine checkups & expert dental treatments.',
      tag: 'Covered',
      buttonText: 'Book Dental',
      path: '/user/sponsored-services',
      icon: <TbDental className="w-5 h-5" />,
      iconBg: 'bg-pink-50',
      iconColor: 'text-pink-600',
      tagBg: 'bg-pink-50 text-pink-600',
      hoverBorder: 'hover:border-pink-300'
    },
    {
      id: 'eye',
      title: 'Eye Consultation',
      description: 'Vision screening & specialist eye care clinics.',
      tag: 'Covered',
      buttonText: 'Book Eye Care',
      path: '/user/sponsored-services',
      icon: <FiEye className="w-5 h-5" />,
      iconBg: 'bg-sky-50',
      iconColor: 'text-sky-600',
      tagBg: 'bg-sky-50 text-sky-600',
      hoverBorder: 'hover:border-sky-300'
    },
    {
      id: 'reports',
      title: 'Health Reports',
      description: 'Access, download & share your medical records.',
      tag: 'Updated',
      buttonText: 'View Reports',
      path: '/user/history',
      icon: <FiFileText className="w-5 h-5" />,
      iconBg: 'bg-indigo-50',
      iconColor: 'text-indigo-600',
      tagBg: 'bg-indigo-50 text-indigo-600',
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
    <div className="w-full space-y-6 pb-10 animate-in fade-in duration-500">
      {/* 1. HERO BANNER */}
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#5301ab] via-[#6610c7] to-[#3c007d] text-white p-6 sm:p-8 lg:p-9 shadow-[0_12px_36px_-12px_rgba(83,1,171,0.45)]">
        {/* Decorative ambient glow */}
        <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#fd5800]/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/4 w-72 h-72 rounded-full bg-purple-400/20 blur-3xl" />

        <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-6">
          {/* Greeting & Actions */}
          <div className="space-y-3 max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/15 text-[11px] font-bold tracking-wide">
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
                onClick={() => navigate('/user/sponsored-services')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#fd5800] hover:bg-[#e55000] text-white text-[13px] font-bold shadow-md shadow-[#fd5800]/30 transition-all"
              >
                Book a Service <FiArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => navigate('/user/sponsored-services')}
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

      {/* 2. BOOK A SERVICE SECTION */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
          <div>
            <h2 className="font-heading text-xl font-extrabold text-gray-900 tracking-tight">
              Book a Service
            </h2>
            <p className="text-[13px] text-gray-500 font-medium mt-0.5">
              Quick, easy, and reliable healthcare — just a few clicks away.
            </p>
          </div>
          <button
            onClick={() => navigate('/user/sponsored-services')}
            className="inline-flex items-center gap-1 text-[13px] font-bold text-[#5301ab] hover:text-[#43008a] transition-colors self-start sm:self-auto"
          >
            View All Services <FiChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {serviceCards.map((service) => (
            <div
              key={service.id}
              onClick={() => navigate(service.path)}
              className={`bg-white rounded-3xl border border-gray-100 p-5 flex flex-col justify-between shadow-[0_4px_20px_-10px_rgba(0,0,0,0.04)] hover:shadow-[0_12px_28px_-12px_rgba(83,1,171,0.14)] hover:-translate-y-0.5 transition-all duration-300 cursor-pointer group ${service.hoverBorder}`}
            >
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${service.iconBg} ${service.iconColor} group-hover:scale-105 transition-transform`}>
                    {service.icon}
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wide ${service.tagBg}`}>
                    {service.tag}
                  </span>
                </div>

                <div>
                  <h3 className="font-heading text-[15px] font-bold text-gray-900 group-hover:text-[#5301ab] transition-colors">
                    {service.title}
                  </h3>
                  <p className="text-[12px] text-gray-500 font-medium mt-1 leading-relaxed">
                    {service.description}
                  </p>
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-gray-50 flex items-center justify-between">
                <span className="text-[12px] font-bold text-gray-800 group-hover:text-[#5301ab] transition-colors">
                  {service.buttonText}
                </span>
                <div className="w-7 h-7 rounded-full bg-gray-50 group-hover:bg-[#5301ab] text-gray-500 group-hover:text-white flex items-center justify-center transition-all">
                  <FiArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. BOTTOM 3-COLUMN WIDGETS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
        {/* Widget 1: Upcoming Booking */}
        <div className="bg-white rounded-3xl border border-gray-100 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.04)] p-6 flex flex-col justify-between">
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
            className="bg-gray-50/80 hover:bg-purple-50/50 transition-colors rounded-2xl p-4 border border-gray-100 hover:border-purple-100 cursor-pointer space-y-4 flex-1 flex flex-col justify-between"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-[#5301ab] text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-sm">
                  PS
                </div>
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#5301ab] bg-purple-100/70 px-2 py-0.5 rounded-md">
                    <FiVideo className="w-3 h-3" /> Tele Consultation
                  </span>
                  <h4 className="text-[14px] font-bold text-gray-900 truncate mt-1">Dr. Priya Sharma</h4>
                  <p className="text-[12px] text-gray-500 font-medium truncate">General Physician</p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-gray-200/70 text-[12px]">
              <div className="flex items-center gap-3 text-gray-700 font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  <FiCalendar className="w-3.5 h-3.5 text-gray-400" /> Thu, Oct 30
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <FiClock className="w-3.5 h-3.5 text-gray-400" /> 11:30 AM
                </span>
              </div>
              <FiChevronRight className="w-4 h-4 text-gray-400" />
            </div>
          </div>
        </div>

        {/* Widget 2: Health Reminders */}
        <div className="bg-white rounded-3xl border border-gray-100 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.04)] p-6 flex flex-col">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-orange-50 text-[#fd5800] flex items-center justify-center">
                <FiBell className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-heading text-[15px] font-bold text-gray-900 leading-tight">Health Reminders</h3>
                <p className="text-[11px] font-medium text-gray-400">{completedRemindersCount} of {reminders.length} completed</p>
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
        <div className="bg-white rounded-3xl border border-gray-100 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.04)] p-6 flex flex-col justify-between">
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