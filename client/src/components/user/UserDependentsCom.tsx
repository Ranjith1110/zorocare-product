import { useState } from 'react';
import type { FC, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiUsers, FiPlus, FiChevronRight, FiEdit2, FiCalendar, FiPhone,
  FiVideo, FiEye, FiShield, FiHome, FiFileText, FiUser,
  FiClock, FiDownload, FiX, FiCheckCircle, FiSun, FiMapPin, FiMail, FiHeart
} from 'react-icons/fi';
import { TbDental, TbFlask } from 'react-icons/tb';

type DetailTab = 'overview' | 'bookings' | 'reports' | 'profile';

interface BookingItem {
  id: string;
  service: string;
  category: 'Tele Consultation' | 'Lab Test' | 'Dental Consultation' | 'Eye Consultation' | 'Wellness Program';
  subtitle: string;
  date: string;
  time: string;
  status: 'Completed' | 'Cancelled' | 'Active' | 'Upcoming';
}

interface ReportItem {
  id: string;
  title: string;
  date: string;
  size: string;
  type: 'lab' | 'dental' | 'eye' | 'summary';
}

interface DependentMember {
  id: number;
  name: string;
  relation: string;
  age: number;
  gender: string;
  phone: string;
  email: string;
  bloodGroup: string;
  location: string;
  avatar: string;
  bookings: BookingItem[];
  reports: ReportItem[];
}

const initialDependents: DependentMember[] = [
  {
    id: 1,
    name: 'Arjun Kumar',
    relation: 'Self',
    age: 32,
    gender: 'Male',
    phone: '+91 98765 43210',
    email: 'arjun.kumar@zorocare.com',
    bloodGroup: 'O+',
    location: 'Bengaluru, Karnataka',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
    bookings: [
      {
        id: 'BK-101',
        service: 'Tele Consultation',
        category: 'Tele Consultation',
        subtitle: 'General Physician',
        date: 'Thu, Nov 14, 2026',
        time: '10:30 AM',
        status: 'Completed'
      },
      {
        id: 'BK-102',
        service: 'Lab Test',
        category: 'Lab Test',
        subtitle: 'Full Body Checkup',
        date: 'Sat, Oct 28, 2026',
        time: '09:00 AM',
        status: 'Completed'
      },
      {
        id: 'BK-103',
        service: 'Dental Consultation',
        category: 'Dental Consultation',
        subtitle: 'Dental Checkup & Cleaning',
        date: 'Mon, Oct 10, 2026',
        time: '11:00 AM',
        status: 'Completed'
      },
      {
        id: 'BK-104',
        service: 'Eye Consultation',
        category: 'Eye Consultation',
        subtitle: 'Vision & Eye Checkup',
        date: 'Tue, Sep 20, 2026',
        time: '04:00 PM',
        status: 'Cancelled'
      },
      {
        id: 'BK-105',
        service: 'Wellness Program',
        category: 'Wellness Program',
        subtitle: 'Yoga – Monthly Plan',
        date: 'Aug 01, 2026',
        time: '—',
        status: 'Active'
      }
    ],
    reports: [
      { id: 'RP-1', title: 'Lab Report – Full Body Checkup', date: 'Oct 28, 2026', size: 'PDF (2.4 MB)', type: 'lab' },
      { id: 'RP-2', title: 'Dental Checkup Report', date: 'Oct 10, 2026', size: 'PDF (1.1 MB)', type: 'dental' },
      { id: 'RP-3', title: 'Eye Checkup Report', date: 'Sep 20, 2026', size: 'PDF (1.8 MB)', type: 'eye' },
      { id: 'RP-4', title: 'Consultation Summary', date: 'Nov 14, 2026', size: 'PDF (0.9 MB)', type: 'summary' }
    ]
  },
  {
    id: 2,
    name: 'Priya Kumar',
    relation: 'Spouse',
    age: 30,
    gender: 'Female',
    phone: '+91 98765 43211',
    email: 'priya.kumar@example.com',
    bloodGroup: 'A+',
    location: 'Bengaluru, Karnataka',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80',
    bookings: [
      {
        id: 'BK-201',
        service: 'Tele Consultation',
        category: 'Tele Consultation',
        subtitle: 'Gynecologist Consultation',
        date: 'Wed, Nov 18, 2026',
        time: '03:00 PM',
        status: 'Completed'
      },
      {
        id: 'BK-202',
        service: 'Lab Test',
        category: 'Lab Test',
        subtitle: 'Thyroid & Vitamin Profile',
        date: 'Fri, Oct 16, 2026',
        time: '08:30 AM',
        status: 'Completed'
      }
    ],
    reports: [
      { id: 'RP-21', title: 'Thyroid & Vitamin Panel', date: 'Oct 16, 2026', size: 'PDF (1.6 MB)', type: 'lab' },
      { id: 'RP-22', title: 'Consultation Summary', date: 'Nov 18, 2026', size: 'PDF (0.7 MB)', type: 'summary' }
    ]
  },
  {
    id: 3,
    name: 'Aditya Kumar',
    relation: 'Son',
    age: 8,
    gender: 'Male',
    phone: '+91 98765 43210',
    email: 'arjun.kumar@zorocare.com',
    bloodGroup: 'O+',
    location: 'Bengaluru, Karnataka',
    avatar: 'https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=200&q=80',
    bookings: [
      {
        id: 'BK-301',
        service: 'Dental Consultation',
        category: 'Dental Consultation',
        subtitle: 'Pediatric Dental Checkup',
        date: 'Sun, Nov 08, 2026',
        time: '10:00 AM',
        status: 'Completed'
      }
    ],
    reports: [
      { id: 'RP-31', title: 'Pediatric Dental Report', date: 'Nov 08, 2026', size: 'PDF (0.8 MB)', type: 'dental' }
    ]
  },
  {
    id: 4,
    name: 'Lakshmi Amma',
    relation: 'Mother',
    age: 62,
    gender: 'Female',
    phone: '+91 98765 43212',
    email: 'lakshmi.amma@example.com',
    bloodGroup: 'B+',
    location: 'Bengaluru, Karnataka',
    avatar: 'https://images.unsplash.com/photo-1581579438747-1dc8d17bbce4?auto=format&fit=crop&w=200&q=80',
    bookings: [
      {
        id: 'BK-401',
        service: 'Eye Consultation',
        category: 'Eye Consultation',
        subtitle: 'Cataract & Retina Screening',
        date: 'Mon, Nov 02, 2026',
        time: '11:15 AM',
        status: 'Completed'
      },
      {
        id: 'BK-402',
        service: 'Wellness Program',
        category: 'Wellness Program',
        subtitle: 'Senior Care Mobility Plan',
        date: 'Oct 01, 2026',
        time: '—',
        status: 'Active'
      }
    ],
    reports: [
      { id: 'RP-41', title: 'Eye Screening Report', date: 'Nov 02, 2026', size: 'PDF (2.1 MB)', type: 'eye' }
    ]
  }
];

const UserDependentsCom: FC = () => {
  const navigate = useNavigate();
  const [dependents, setDependents] = useState<DependentMember[]>(initialDependents);
  const [selectedId, setSelectedId] = useState<number>(1);
  const [activeTab, setActiveTab] = useState<DetailTab>('bookings');
  const [serviceFilter, setServiceFilter] = useState<string>('All Services');

  // Add Dependent Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    relation: 'Spouse',
    age: '',
    gender: 'Female',
    phone: '',
    bloodGroup: 'O+'
  });
  const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});

  const selectedMember = dependents.find((m) => m.id === selectedId) || dependents[0];

  const filteredBookings = selectedMember.bookings.filter((b) =>
    serviceFilter === 'All Services' ? true : b.category === serviceFilter
  );

  const quickActions: { label: string; icon: ReactNode; color: string; path: string }[] = [
    { label: 'Tele Consultation', icon: <FiVideo className="w-5 h-5" />, color: 'text-[#6d28d9]', path: '/user/sponsored-services' },
    { label: 'Book Lab Test', icon: <TbFlask className="w-5 h-5" />, color: 'text-blue-600', path: '/user/sponsored-services' },
    { label: 'Dental Care', icon: <TbDental className="w-5 h-5" />, color: 'text-pink-600', path: '/user/sponsored-services' },
    { label: 'Eye Care', icon: <FiEye className="w-5 h-5" />, color: 'text-sky-600', path: '/user/sponsored-services' },
    { label: 'Care Programs', icon: <FiShield className="w-5 h-5" />, color: 'text-[#5301ab]', path: '/user/sponsored-services' }
  ];

  const getBookingIcon = (category: BookingItem['category']) => {
    switch (category) {
      case 'Tele Consultation':
        return { icon: <FiVideo className="w-4 h-4" />, bg: 'bg-purple-50 text-[#6d28d9]' };
      case 'Lab Test':
        return { icon: <TbFlask className="w-4 h-4" />, bg: 'bg-blue-50 text-blue-600' };
      case 'Dental Consultation':
        return { icon: <TbDental className="w-4 h-4" />, bg: 'bg-pink-50 text-pink-600' };
      case 'Eye Consultation':
        return { icon: <FiEye className="w-4 h-4" />, bg: 'bg-sky-50 text-sky-600' };
      case 'Wellness Program':
        return { icon: <FiSun className="w-4 h-4" />, bg: 'bg-emerald-50 text-emerald-600' };
    }
  };

  const getReportIcon = (type: ReportItem['type']) => {
    switch (type) {
      case 'lab':
        return { icon: <TbFlask className="w-4 h-4" />, bg: 'bg-blue-50 text-blue-600' };
      case 'dental':
        return { icon: <TbDental className="w-4 h-4" />, bg: 'bg-pink-50 text-pink-600' };
      case 'eye':
        return { icon: <FiEye className="w-4 h-4" />, bg: 'bg-sky-50 text-sky-600' };
      case 'summary':
        return { icon: <FiFileText className="w-4 h-4" />, bg: 'bg-purple-50 text-[#5301ab]' };
    }
  };

  const getStatusBadge = (status: BookingItem['status']) => {
    switch (status) {
      case 'Completed':
        return 'bg-emerald-50 text-emerald-700 border-emerald-100';
      case 'Cancelled':
        return 'bg-red-50 text-red-600 border-red-100';
      case 'Active':
        return 'bg-blue-50 text-blue-600 border-blue-100';
      case 'Upcoming':
        return 'bg-purple-50 text-[#5301ab] border-purple-100';
    }
  };

  const handleAddDependent = (e: React.FormEvent) => {
    e.preventDefault();
    const errors: { [key: string]: string } = {};
    if (!formData.name.trim()) errors.name = 'Full name is required';
    if (!formData.age || Number(formData.age) <= 0) errors.age = 'Valid age is required';
    if (!formData.phone.trim()) errors.phone = 'Mobile number is required';

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    const newMember: DependentMember = {
      id: Date.now(),
      name: formData.name.trim(),
      relation: formData.relation,
      age: Number(formData.age),
      gender: formData.gender,
      phone: formData.phone.trim(),
      email: 'family@zorocare.com',
      bloodGroup: formData.bloodGroup,
      location: 'Bengaluru, Karnataka',
      avatar: '',
      bookings: [],
      reports: []
    };

    setDependents((prev) => [...prev, newMember]);
    setSelectedId(newMember.id);
    setFormData({ name: '', relation: 'Spouse', age: '', gender: 'Female', phone: '', bloodGroup: 'O+' });
    setFormErrors({});
    setIsAddModalOpen(false);
  };

  return (
    <div className="w-full space-y-6 pb-10 animate-in fade-in duration-500">
      {/* Add Dependent Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl border border-gray-100 relative animate-in zoom-in-95 duration-200">
            <button
              onClick={() => { setIsAddModalOpen(false); setFormErrors({}); }}
              className="absolute top-5 right-5 p-2 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
            >
              <FiX className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-11 h-11 rounded-2xl bg-purple-100 text-[#5301ab] flex items-center justify-center">
                <FiUsers className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-heading text-[18px] font-bold text-gray-900">Add Family Member</h3>
                <p className="text-[12px] text-gray-500 font-medium">Add a dependent to book & track services</p>
              </div>
            </div>

            <form onSubmit={handleAddDependent} className="space-y-4">
              <div>
                <label className="block text-[12px] font-semibold text-gray-700 mb-1">Full Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => { setFormData({ ...formData, name: e.target.value }); setFormErrors({ ...formErrors, name: '' }); }}
                  placeholder="Enter full name"
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-[13px] outline-none transition-all ${
                    formErrors.name ? 'border-red-500 bg-red-50/40' : 'border-gray-200 focus:border-[#5301ab]'
                  }`}
                />
                {formErrors.name && <p className="text-red-500 text-[11px] font-semibold mt-1">{formErrors.name}</p>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-semibold text-gray-700 mb-1">Relation</label>
                  <select
                    value={formData.relation}
                    onChange={(e) => setFormData({ ...formData, relation: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:border-[#5301ab] text-[13px] outline-none bg-white"
                  >
                    {['Spouse', 'Son', 'Daughter', 'Mother', 'Father', 'Other'].map((rel) => (
                      <option key={rel} value={rel}>{rel}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[12px] font-semibold text-gray-700 mb-1">Age (Years)</label>
                  <input
                    type="number"
                    value={formData.age}
                    onChange={(e) => { setFormData({ ...formData, age: e.target.value }); setFormErrors({ ...formErrors, age: '' }); }}
                    placeholder="e.g. 28"
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-[13px] outline-none transition-all ${
                      formErrors.age ? 'border-red-500 bg-red-50/40' : 'border-gray-200 focus:border-[#5301ab]'
                    }`}
                  />
                  {formErrors.age && <p className="text-red-500 text-[11px] font-semibold mt-1">{formErrors.age}</p>}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-semibold text-gray-700 mb-1">Gender</label>
                  <select
                    value={formData.gender}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:border-[#5301ab] text-[13px] outline-none bg-white"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[12px] font-semibold text-gray-700 mb-1">Blood Group</label>
                  <select
                    value={formData.bloodGroup}
                    onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:border-[#5301ab] text-[13px] outline-none bg-white"
                  >
                    {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((bg) => (
                      <option key={bg} value={bg}>{bg}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-gray-700 mb-1">Mobile Number</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => { setFormData({ ...formData, phone: e.target.value }); setFormErrors({ ...formErrors, phone: '' }); }}
                  placeholder="+91 98765 43210"
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-[13px] outline-none transition-all ${
                    formErrors.phone ? 'border-red-500 bg-red-50/40' : 'border-gray-200 focus:border-[#5301ab]'
                  }`}
                />
                {formErrors.phone && <p className="text-red-500 text-[11px] font-semibold mt-1">{formErrors.phone}</p>}
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => { setIsAddModalOpen(false); setFormErrors({}); }}
                  className="px-4 py-2.5 rounded-xl text-[13px] font-bold text-gray-600 hover:bg-gray-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#5301ab] hover:bg-[#43008a] text-white text-[13px] font-bold shadow-md shadow-[#5301ab]/20 transition-all"
                >
                  <FiCheckCircle className="w-4 h-4" /> Save Dependent
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PAGE HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-heading text-2xl sm:text-[28px] font-extrabold text-gray-900 tracking-tight leading-none">
              Dependents
            </h1>
            <FiUsers className="w-6 h-6 text-[#5301ab]" />
          </div>
          <p className="text-[13px] text-gray-500 font-medium mt-1.5">
            Manage your family members, their bookings and health records in one place.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-3 bg-[#f3e8ff]/70 border border-purple-100 px-4 py-2.5 rounded-2xl">
            <FiUsers className="w-5 h-5 text-[#5301ab]" />
            <div>
              <p className="text-[11px] font-semibold text-gray-500 leading-none">Total Dependents</p>
              <p className="font-heading text-[16px] font-extrabold text-gray-900 mt-1 leading-none">
                {dependents.length} <span className="text-gray-400 font-bold">/ 10</span>
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white border border-[#5301ab]/30 text-[#5301ab] hover:bg-[#5301ab]/5 text-[13px] font-bold shadow-sm transition-all"
          >
            <FiPlus className="w-4 h-4" /> Add Dependent
          </button>
        </div>
      </div>

      {/* MAIN 2-COLUMN WORKSPACE */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT SIDEBAR: Family Members List */}
        <div className="xl:col-span-3 bg-white rounded-3xl border border-gray-100 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.04)] p-4 flex flex-col gap-4">
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="w-full py-3 px-4 rounded-xl bg-[#5301ab] hover:bg-[#43008a] text-white text-[13px] font-bold flex items-center justify-center gap-2 shadow-md shadow-[#5301ab]/20 transition-all"
          >
            <FiPlus className="w-4 h-4" /> Add Dependent
          </button>

          <div className="space-y-2">
            {dependents.map((member) => {
              const isSelected = member.id === selectedMember.id;
              return (
                <button
                  key={member.id}
                  onClick={() => setSelectedId(member.id)}
                  className={`w-full flex items-center justify-between p-3 rounded-2xl border text-left transition-all ${
                    isSelected
                      ? 'bg-[#f5f3ff] border-[#5301ab]/50 shadow-sm'
                      : 'bg-white border-transparent hover:bg-gray-50 hover:border-gray-100'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {member.avatar ? (
                      <img
                        src={member.avatar}
                        alt={member.name}
                        className="w-11 h-11 rounded-full object-cover border border-gray-200 shrink-0"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-full bg-purple-100 text-[#5301ab] font-bold text-sm flex items-center justify-center shrink-0">
                        {member.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold text-gray-900 truncate">{member.name}</p>
                      <p className="text-[11px] font-medium text-gray-500 mt-0.5 truncate">
                        {member.relation} • {member.age} Years
                      </p>
                    </div>
                  </div>
                  <FiChevronRight className={`w-4 h-4 shrink-0 ${isSelected ? 'text-[#5301ab]' : 'text-gray-400'}`} />
                </button>
              );
            })}
          </div>

          {/* Helper Info Card */}
          <div className="mt-2 rounded-2xl bg-gradient-to-br from-[#f3e8ff] via-[#faf5ff] to-[#ede9fe] border border-purple-100/80 p-4 flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white text-[#5301ab] shadow-sm flex items-center justify-center shrink-0">
              <FiShield className="w-5 h-5" />
            </div>
            <p className="text-[11px] text-gray-600 font-medium leading-relaxed">
              Add your family members <strong className="text-gray-900">(Dependents)</strong> to book services, track bookings, and access their health records easily.
            </p>
          </div>
        </div>

        {/* RIGHT MAIN CONTENT */}
        <div className="xl:col-span-9 space-y-5">
          {/* Top Profile & Quick Service Actions Card */}
          <div className="bg-white rounded-3xl border border-gray-100 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.04)] overflow-hidden">
            <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              {/* Profile Info */}
              <div className="flex items-center gap-4">
                <div className="relative shrink-0">
                  {selectedMember.avatar ? (
                    <img
                      src={selectedMember.avatar}
                      alt={selectedMember.name}
                      className="w-20 h-20 rounded-full object-cover border-2 border-purple-100 shadow-sm"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-full bg-purple-100 text-[#5301ab] font-extrabold text-2xl flex items-center justify-center border-2 border-purple-200">
                      {selectedMember.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <button
                    onClick={() => setActiveTab('profile')}
                    title="Edit Profile"
                    className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-[#5301ab] text-white flex items-center justify-center shadow-md border-2 border-white hover:bg-[#43008a] transition-colors"
                  >
                    <FiEdit2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h2 className="font-heading text-xl sm:text-2xl font-extrabold text-gray-900 leading-tight">
                      {selectedMember.name}
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 text-[#5301ab]">
                      {selectedMember.relation}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-2 text-[12px] font-semibold text-gray-600">
                    <span className="inline-flex items-center gap-1.5">
                      <FiCalendar className="w-3.5 h-3.5 text-[#5301ab]" /> {selectedMember.age} Years
                    </span>
                    <span className="text-gray-300 hidden sm:inline">|</span>
                    <span className="inline-flex items-center gap-1.5">
                      <FiUser className="w-3.5 h-3.5 text-[#5301ab]" /> {selectedMember.gender}
                    </span>
                    <span className="text-gray-300 hidden sm:inline">|</span>
                    <span className="inline-flex items-center gap-1.5">
                      <FiPhone className="w-3.5 h-3.5 text-[#5301ab]" /> {selectedMember.phone}
                    </span>
                  </div>
                </div>
              </div>

              {/* 5 Quick Service Tiles */}
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5 shrink-0">
                {quickActions.map((action) => (
                  <button
                    key={action.label}
                    onClick={() => navigate(action.path)}
                    className="flex flex-col items-center justify-center text-center p-3 rounded-2xl bg-gray-50/80 hover:bg-[#f5f3ff] border border-gray-100 hover:border-[#5301ab]/30 transition-all group min-w-[84px]"
                  >
                    <div className={`${action.color} mb-1.5 group-hover:scale-110 transition-transform`}>
                      {action.icon}
                    </div>
                    <span className="text-[11px] font-bold text-gray-700 leading-tight">
                      {action.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Sub-Navigation Tabs */}
            <div className="px-5 sm:px-6 border-t border-gray-100 flex items-center gap-2 sm:gap-4 overflow-x-auto [&::-webkit-scrollbar]:hidden">
              {[
                { id: 'overview' as DetailTab, label: 'Overview', icon: <FiHome className="w-4 h-4" /> },
                { id: 'bookings' as DetailTab, label: 'Booking History', icon: <FiCalendar className="w-4 h-4" /> },
                { id: 'reports' as DetailTab, label: 'Reports', icon: <FiFileText className="w-4 h-4" /> },
                { id: 'profile' as DetailTab, label: 'Profile & Details', icon: <FiUser className="w-4 h-4" /> }
              ].map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative flex items-center gap-2 px-4 py-3.5 text-[13px] font-bold whitespace-nowrap transition-colors ${
                      isActive ? 'text-[#5301ab]' : 'text-gray-500 hover:text-gray-800'
                    }`}
                  >
                    <span className={`px-3 py-1.5 rounded-xl flex items-center gap-2 ${isActive ? 'bg-[#f3e8ff]' : ''}`}>
                      {tab.icon}
                      {tab.label}
                    </span>
                    {isActive && (
                      <span className="absolute bottom-0 left-3 right-3 h-0.5 bg-[#5301ab] rounded-full" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* TAB CONTENT: BOOKING HISTORY + HEALTH REPORTS (Default Split View) */}
          {activeTab === 'bookings' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start animate-in fade-in duration-300">
              {/* Booking History Card */}
              <div className="lg:col-span-8 bg-white rounded-3xl border border-gray-100 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.04)] p-5 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-purple-50 text-[#5301ab] flex items-center justify-center shrink-0 mt-0.5">
                      <FiCalendar className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-heading text-[16px] font-bold text-gray-900">Booking History</h3>
                      <p className="text-[12px] text-gray-500 font-medium">
                        All services booked for {selectedMember.name}.
                      </p>
                    </div>
                  </div>

                  <select
                    value={serviceFilter}
                    onChange={(e) => setServiceFilter(e.target.value)}
                    className="px-3.5 py-2 rounded-full border border-gray-200 text-[12px] font-semibold text-gray-700 bg-white outline-none focus:border-[#5301ab] cursor-pointer"
                  >
                    <option value="All Services">All Services</option>
                    <option value="Tele Consultation">Tele Consultation</option>
                    <option value="Lab Test">Lab Test</option>
                    <option value="Dental Consultation">Dental Consultation</option>
                    <option value="Eye Consultation">Eye Consultation</option>
                    <option value="Wellness Program">Wellness Program</option>
                  </select>
                </div>

                {filteredBookings.length === 0 ? (
                  <div className="text-center py-12 bg-gray-50/70 rounded-2xl border border-dashed border-gray-200">
                    <p className="text-[13px] font-semibold text-gray-500">No bookings found for this filter.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredBookings.map((booking) => {
                      const iconMeta = getBookingIcon(booking.category);
                      return (
                        <div
                          key={booking.id}
                          className="p-3.5 sm:p-4 rounded-2xl bg-gray-50/70 hover:bg-gray-50 border border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconMeta.bg}`}>
                              {iconMeta.icon}
                            </div>
                            <div className="min-w-0">
                              <h4 className="text-[13px] font-bold text-gray-900 truncate">{booking.service}</h4>
                              <p className="text-[11px] text-gray-500 font-medium truncate mt-0.5">{booking.subtitle}</p>
                            </div>
                          </div>

                          <div className="flex flex-wrap sm:flex-nowrap items-center justify-between sm:justify-end gap-3 sm:gap-5">
                            <div className="text-[11px] text-gray-600 font-semibold space-y-0.5 min-w-[115px]">
                              <div className="flex items-center gap-1.5">
                                <FiCalendar className="w-3.5 h-3.5 text-gray-400" />
                                <span>{booking.date}</span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <FiClock className="w-3.5 h-3.5 text-gray-400" />
                                <span>{booking.time}</span>
                              </div>
                            </div>

                            <span className={`px-3 py-1 rounded-full text-[11px] font-bold border ${getStatusBadge(booking.status)}`}>
                              {booking.status}
                            </span>

                            <button
                              onClick={() => navigate('/user/history')}
                              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-white border border-gray-200 hover:border-[#5301ab]/40 text-[11px] font-bold text-gray-800 hover:text-[#5301ab] shadow-sm transition-all whitespace-nowrap"
                            >
                              View Details <FiChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Health Reports Card */}
              <div className="lg:col-span-4 bg-white rounded-3xl border border-gray-100 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.04)] p-5 sm:p-6">
                <div className="flex items-start gap-3 mb-5">
                  <div className="w-9 h-9 rounded-xl bg-purple-50 text-[#5301ab] flex items-center justify-center shrink-0 mt-0.5">
                    <FiFileText className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-heading text-[16px] font-bold text-gray-900">Health Reports</h3>
                    <p className="text-[12px] text-gray-500 font-medium">
                      Medical reports and test results for {selectedMember.name}.
                    </p>
                  </div>
                </div>

                {selectedMember.reports.length === 0 ? (
                  <div className="text-center py-10 bg-gray-50/70 rounded-2xl border border-dashed border-gray-200">
                    <p className="text-[12px] font-semibold text-gray-500">No health reports uploaded yet.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {selectedMember.reports.map((report) => {
                      const iconMeta = getReportIcon(report.type);
                      return (
                        <div
                          key={report.id}
                          className="p-3.5 rounded-2xl bg-gray-50/70 hover:bg-[#f5f3ff]/60 border border-gray-100 flex items-center justify-between gap-3 transition-colors group"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${iconMeta.bg}`}>
                              {iconMeta.icon}
                            </div>
                            <div className="min-w-0">
                              <h4 className="text-[12px] font-bold text-gray-900 truncate">{report.title}</h4>
                              <p className="text-[11px] text-gray-500 font-medium mt-0.5 truncate">
                                {report.date} • {report.size}
                              </p>
                            </div>
                          </div>

                          <button
                            title="Download Report"
                            className="w-8 h-8 rounded-full bg-white border border-gray-200 text-[#5301ab] hover:bg-[#5301ab] hover:text-white flex items-center justify-center shrink-0 transition-all shadow-sm"
                          >
                            <FiDownload className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB CONTENT: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 animate-in fade-in duration-300">
              <div className="bg-white rounded-3xl border border-gray-100 p-5 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.04)] flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-purple-50 text-[#5301ab] flex items-center justify-center">
                  <FiCalendar className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Total Bookings</p>
                  <p className="font-heading text-2xl font-extrabold text-gray-900">{selectedMember.bookings.length}</p>
                </div>
              </div>

              <div className="bg-white rounded-3xl border border-gray-100 p-5 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.04)] flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <FiFileText className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Health Reports</p>
                  <p className="font-heading text-2xl font-extrabold text-gray-900">{selectedMember.reports.length}</p>
                </div>
              </div>

              <div className="bg-white rounded-3xl border border-gray-100 p-5 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.04)] flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <FiHeart className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Blood Group</p>
                  <p className="font-heading text-2xl font-extrabold text-gray-900">{selectedMember.bloodGroup}</p>
                </div>
              </div>
            </div>
          )}

          {/* TAB CONTENT: REPORTS ONLY */}
          {activeTab === 'reports' && (
            <div className="bg-white rounded-3xl border border-gray-100 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.04)] p-6 animate-in fade-in duration-300">
              <h3 className="font-heading text-[16px] font-bold text-gray-900 mb-4">
                All Medical Reports for {selectedMember.name}
              </h3>
              {selectedMember.reports.length === 0 ? (
                <p className="text-[13px] text-gray-500 py-8 text-center">No reports available.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {selectedMember.reports.map((report) => {
                    const iconMeta = getReportIcon(report.type);
                    return (
                      <div key={report.id} className="p-4 rounded-2xl bg-gray-50/70 border border-gray-100 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconMeta.bg}`}>
                            {iconMeta.icon}
                          </div>
                          <div className="min-w-0">
                            <p className="text-[13px] font-bold text-gray-900 truncate">{report.title}</p>
                            <p className="text-[11px] text-gray-500 font-medium">{report.date} • {report.size}</p>
                          </div>
                        </div>
                        <button className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-gray-200 hover:border-[#5301ab] text-[#5301ab] text-[12px] font-bold shadow-sm transition-all">
                          <FiDownload className="w-3.5 h-3.5" /> Download
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB CONTENT: PROFILE & DETAILS */}
          {activeTab === 'profile' && (
            <div className="bg-white rounded-3xl border border-gray-100 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.04)] p-6 animate-in fade-in duration-300">
              <h3 className="font-heading text-[16px] font-bold text-gray-900 mb-5">Personal Details</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-gray-50/80 border border-gray-100 flex items-center gap-3">
                  <FiUser className="w-4 h-4 text-[#5301ab]" />
                  <div>
                    <p className="text-[10px] font-bold uppercase text-gray-400">Full Name</p>
                    <p className="text-[13px] font-bold text-gray-900">{selectedMember.name}</p>
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-gray-50/80 border border-gray-100 flex items-center gap-3">
                  <FiMail className="w-4 h-4 text-[#5301ab]" />
                  <div>
                    <p className="text-[10px] font-bold uppercase text-gray-400">Email Address</p>
                    <p className="text-[13px] font-bold text-gray-900">{selectedMember.email}</p>
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-gray-50/80 border border-gray-100 flex items-center gap-3">
                  <FiPhone className="w-4 h-4 text-[#5301ab]" />
                  <div>
                    <p className="text-[10px] font-bold uppercase text-gray-400">Phone Number</p>
                    <p className="text-[13px] font-bold text-gray-900">{selectedMember.phone}</p>
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-gray-50/80 border border-gray-100 flex items-center gap-3">
                  <FiMapPin className="w-4 h-4 text-[#5301ab]" />
                  <div>
                    <p className="text-[10px] font-bold uppercase text-gray-400">Location</p>
                    <p className="text-[13px] font-bold text-gray-900">{selectedMember.location}</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UserDependentsCom;