import { useState, useEffect, useCallback } from 'react';
import type { FC, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import Cropper from 'react-easy-crop';
import type { Area, Point } from 'react-easy-crop';
import {
  FiUsers, FiPlus, FiChevronRight, FiEdit2, FiCalendar, FiPhone,
  FiVideo, FiEye, FiShield, FiHome, FiFileText, FiUser,
  FiDownload, FiX, FiCheckCircle, FiMapPin, FiMail, FiHeart,
  FiTrash2, FiUpload, FiLoader, FiCrop, FiZoomIn, FiZoomOut
} from 'react-icons/fi';
import { TbDental, TbFlask } from 'react-icons/tb';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

type DetailTab = 'overview' | 'bookings' | 'reports' | 'profile';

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
}

const emptyForm = {
  name: '',
  relation: 'Spouse',
  age: '',
  gender: 'Female',
  phone: '',
  email: '',
  bloodGroup: 'O+',
  location: '',
  avatar: ''
};

// Helper to render cropped area onto a 400x400 canvas and return a base64 JPEG
const getCroppedImg = (imageSrc: string, pixelCrop: Area): Promise<string> => {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.src = imageSrc;
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      const canvas = document.createElement('canvas');
      const outputSize = 400;
      canvas.width = outputSize;
      canvas.height = outputSize;
      const ctx = canvas.getContext('2d');

      if (!ctx) {
        reject(new Error('Could not initialize canvas context'));
        return;
      }

      ctx.drawImage(
        image,
        pixelCrop.x,
        pixelCrop.y,
        pixelCrop.width,
        pixelCrop.height,
        0,
        0,
        outputSize,
        outputSize
      );

      resolve(canvas.toDataURL('image/jpeg', 0.9));
    };
    image.onerror = (err) => reject(err);
  });
};

const UserDependentsCom: FC = () => {
  const navigate = useNavigate();
  const [dependents, setDependents] = useState<DependentMember[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<DetailTab>('overview');
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string>('');
  const [toastMsg, setToastMsg] = useState<string>('');

  // Add / Edit Modal State
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState(emptyForm);
  const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});

  // Image Cropper State
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState<number>(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [cropping, setCropping] = useState<boolean>(false);

  const getToken = () =>
    sessionStorage.getItem('user_token') || localStorage.getItem('user_token') || '';

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3500);
  };

  const fetchDependents = useCallback(async () => {
    setLoading(true);
    setApiError('');
    try {
      const token = getToken();
      const response = await fetch(`${API_URL}/api/user/dependents`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Failed to load dependents.');
      }

      const mapped: DependentMember[] = (result.data || []).map((row: any) => ({
        id: row.id,
        name: row.name,
        relation: row.relation,
        age: row.age,
        gender: row.gender,
        phone: row.phone,
        email: row.email || '',
        bloodGroup: row.blood_group || '',
        location: row.location || '',
        avatar: row.avatar || ''
      }));

      setDependents(mapped);
      setSelectedId((prev) => {
        if (prev && mapped.some((m) => m.id === prev)) return prev;
        return mapped.length > 0 ? mapped[0].id : null;
      });
    } catch (err: any) {
      setApiError(err.message || 'Unable to load family members.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDependents();
  }, [fetchDependents]);

  const selectedMember = dependents.find((m) => m.id === selectedId) || dependents[0] || null;

  const quickActions: { label: string; serviceId: string; icon: ReactNode; iconBg: string; color: string; path: string }[] = [
    { label: 'Tele Consult', serviceId: 'tele-consultation', icon: <FiVideo className="w-4 h-4" />, iconBg: 'bg-purple-50', color: 'text-[#5301ab]', path: '/user/services' },
    { label: 'Lab Test', serviceId: 'lab-test', icon: <TbFlask className="w-4 h-4" />, iconBg: 'bg-blue-50', color: 'text-blue-600', path: '/user/services' },
    { label: 'Dental Care', serviceId: 'dental-care', icon: <TbDental className="w-4 h-4" />, iconBg: 'bg-pink-50', color: 'text-pink-600', path: '/user/services' },
    { label: 'Eye Care', serviceId: 'eye-care', icon: <FiEye className="w-4 h-4" />, iconBg: 'bg-sky-50', color: 'text-sky-600', path: '/user/services' },
    { label: 'Care Plans', serviceId: 'full-body-checkup', icon: <FiShield className="w-4 h-4" />, iconBg: 'bg-amber-50', color: 'text-amber-600', path: '/user/services' }
  ];

  const handleNavigateToServices = (serviceId?: string) => {
    navigate('/user/services', {
      state: {
        ...(selectedMember ? { dependentId: selectedMember.id, dependentName: selectedMember.name } : {}),
        ...(serviceId ? { serviceId } : {})
      }
    });
  };

  const openAddModal = () => {
    setEditingId(null);
    setFormData(emptyForm);
    setFormErrors({});
    setIsModalOpen(true);
  };

  const openEditModal = (member: DependentMember) => {
    setEditingId(member.id);
    setFormData({
      name: member.name,
      relation: member.relation,
      age: String(member.age),
      gender: member.gender,
      phone: member.phone,
      email: member.email || '',
      bloodGroup: member.bloodGroup || 'O+',
      location: member.location || '',
      avatar: member.avatar || ''
    });
    setFormErrors({});
    setIsModalOpen(true);
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Reset input value so the same file can be re-selected if cancelled
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setFormErrors((prev) => ({ ...prev, avatar: 'Please select a valid image file.' }));
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setFormErrors((prev) => ({ ...prev, avatar: 'Image must be smaller than 5MB.' }));
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setCropImageSrc(reader.result as string);
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setFormErrors((prev) => ({ ...prev, avatar: '' }));
    };
    reader.readAsDataURL(file);
  };

  const onCropComplete = useCallback((_croppedArea: Area, croppedPixels: Area) => {
    setCroppedAreaPixels(croppedPixels);
  }, []);

  const handleApplyCrop = async () => {
    if (!cropImageSrc || !croppedAreaPixels) return;
    setCropping(true);
    try {
      const croppedBase64 = await getCroppedImg(cropImageSrc, croppedAreaPixels);
      setFormData((prev) => ({ ...prev, avatar: croppedBase64 }));
      setCropImageSrc(null);
    } catch (err) {
      console.error('Crop error:', err);
      setFormErrors((prev) => ({ ...prev, avatar: 'Failed to crop image. Please try again.' }));
    } finally {
      setCropping(false);
    }
  };

  const handleSubmitDependent = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: { [key: string]: string } = {};

    if (!formData.name.trim()) errors.name = 'Full name is required';
    if (!formData.age || Number(formData.age) <= 0 || Number(formData.age) > 120) {
      errors.age = 'Enter a valid age';
    }
    if (!formData.phone.trim()) errors.phone = 'Mobile number is required';
    if (formData.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      errors.email = 'Enter a valid email address';
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      const token = getToken();
      const url = editingId
        ? `${API_URL}/api/user/dependents/${editingId}`
        : `${API_URL}/api/user/dependents`;
      const method = editingId ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: formData.name.trim(),
          relation: formData.relation,
          age: Number(formData.age),
          gender: formData.gender,
          phone: formData.phone.trim(),
          email: formData.email.trim() || null,
          bloodGroup: formData.bloodGroup || null,
          location: formData.location.trim() || null,
          avatar: formData.avatar || null
        })
      });

      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Failed to save dependent.');
      }

      const savedRow = result.data;
      const savedMember: DependentMember = {
        id: savedRow.id,
        name: savedRow.name,
        relation: savedRow.relation,
        age: savedRow.age,
        gender: savedRow.gender,
        phone: savedRow.phone,
        email: savedRow.email || '',
        bloodGroup: savedRow.blood_group || '',
        location: savedRow.location || '',
        avatar: savedRow.avatar || ''
      };

      if (editingId) {
        setDependents((prev) => prev.map((m) => (m.id === editingId ? savedMember : m)));
        showToast('Dependent details updated successfully.');
      } else {
        setDependents((prev) => [...prev, savedMember]);
        setSelectedId(savedMember.id);
        showToast('Family member added successfully.');
      }

      setIsModalOpen(false);
      setFormData(emptyForm);
      setEditingId(null);
      setFormErrors({});
    } catch (err: any) {
      setFormErrors({ submit: err.message || 'Something went wrong.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteDependent = async (id: number) => {
    if (!window.confirm('Are you sure you want to remove this family member?')) return;

    try {
      const token = getToken();
      const response = await fetch(`${API_URL}/api/user/dependents/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Failed to delete dependent.');
      }

      const updated = dependents.filter((m) => m.id !== id);
      setDependents(updated);
      setSelectedId(updated.length > 0 ? updated[0].id : null);
      showToast('Dependent removed successfully.');
    } catch (err: any) {
      setApiError(err.message || 'Failed to delete dependent.');
    }
  };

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

      {/* Image Cropper Modal (z-[60] so it sits cleanly above the Add/Edit modal) */}
      {cropImageSrc && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-gray-900/75 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl p-5 sm:p-6 max-w-md w-full shadow-2xl border border-gray-100 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-100 text-[#5301ab] flex items-center justify-center">
                  <FiCrop className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-heading text-[16px] font-bold text-gray-900">Crop Profile Photo</h3>
                  <p className="text-[11px] text-gray-500 font-medium">Drag to reposition and zoom to fit</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCropImageSrc(null)}
                className="p-2 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>

            {/* Cropper Canvas Area */}
            <div className="relative w-full h-72 rounded-2xl overflow-hidden bg-gray-900">
              <Cropper
                image={cropImageSrc}
                crop={crop}
                zoom={zoom}
                aspect={1}
                cropShape="round"
                showGrid={false}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={onCropComplete}
              />
            </div>

            {/* Zoom Control */}
            <div className="flex items-center gap-3 px-1">
              <FiZoomOut className="w-4 h-4 text-gray-400 shrink-0" />
              <input
                type="range"
                min={1}
                max={3}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-full accent-[#5301ab] cursor-pointer"
              />
              <FiZoomIn className="w-4 h-4 text-[#5301ab] shrink-0" />
            </div>

            <div className="flex justify-end gap-2.5 pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setCropImageSrc(null)}
                className="px-4 py-2.5 rounded-xl text-[13px] font-bold text-gray-600 hover:bg-gray-100 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={cropping}
                onClick={handleApplyCrop}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#5301ab] hover:bg-[#43008a] disabled:opacity-60 text-white text-[13px] font-bold shadow-md shadow-[#5301ab]/20 transition-all"
              >
                {cropping ? <FiLoader className="w-4 h-4 animate-spin" /> : <FiCheckCircle className="w-4 h-4" />}
                {cropping ? 'Cropping...' : 'Apply Crop'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Dependent Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-gray-100 relative animate-in zoom-in-95 duration-200">
            <button
              onClick={() => { setIsModalOpen(false); setFormErrors({}); }}
              className="absolute top-5 right-5 p-2 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
            >
              <FiX className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3.5 mb-5">
              <div className="w-11 h-11 rounded-2xl bg-purple-100 text-[#5301ab] flex items-center justify-center shrink-0">
                <FiUsers className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-heading text-[18px] font-bold text-gray-900">
                  {editingId ? 'Edit Family Member' : 'Add Family Member'}
                </h3>
                <p className="text-[12px] text-gray-500 font-medium">
                  Profile photo is optional — upload and crop anytime.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmitDependent} className="space-y-4">
              {/* Optional Profile Photo Upload with Crop */}
              <div className="flex items-center gap-4 p-3.5 rounded-2xl bg-gray-50/80 border border-gray-100">
                {formData.avatar ? (
                  <img
                    src={formData.avatar}
                    alt="Preview"
                    className="w-14 h-14 rounded-full object-cover border-2 border-[#5301ab]/30 shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-purple-100 text-[#5301ab] font-extrabold text-lg flex items-center justify-center shrink-0">
                    {formData.name.trim() ? formData.name.trim().charAt(0).toUpperCase() : <FiUser className="w-6 h-6" />}
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  <p className="text-[12px] font-bold text-gray-800">
                    Profile Photo <span className="text-gray-400 font-medium">(Optional)</span>
                  </p>
                  <div className="flex flex-wrap items-center gap-2 mt-1.5">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-gray-200 hover:border-[#5301ab]/40 text-[11px] font-bold text-[#5301ab] cursor-pointer shadow-xs transition-all">
                      <FiUpload className="w-3.5 h-3.5" />
                      <span>{formData.avatar ? 'Change & Crop' : 'Upload & Crop'}</span>
                      <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
                    </label>
                    {formData.avatar && (
                      <button
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, avatar: '' }))}
                        className="text-[11px] font-bold text-red-500 hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  {formErrors.avatar && <p className="text-red-500 text-[11px] font-semibold mt-1">{formErrors.avatar}</p>}
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-gray-700 mb-1">Full Name *</label>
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
                  <label className="block text-[12px] font-semibold text-gray-700 mb-1">Relation *</label>
                  <select
                    value={formData.relation}
                    onChange={(e) => setFormData({ ...formData, relation: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:border-[#5301ab] text-[13px] outline-none bg-white"
                  >
                    {['Self', 'Spouse', 'Son', 'Daughter', 'Mother', 'Father', 'Sibling', 'Other'].map((rel) => (
                      <option key={rel} value={rel}>{rel}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[12px] font-semibold text-gray-700 mb-1">Age (Years) *</label>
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
                  <label className="block text-[12px] font-semibold text-gray-700 mb-1">Gender *</label>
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
                  <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                    Blood Group <span className="text-gray-400 font-normal">(Optional)</span>
                  </label>
                  <select
                    value={formData.bloodGroup}
                    onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:border-[#5301ab] text-[13px] outline-none bg-white"
                  >
                    <option value="">Not Specified</option>
                    {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((bg) => (
                      <option key={bg} value={bg}>{bg}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-semibold text-gray-700 mb-1">Mobile Number *</label>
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

                <div>
                  <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                    Email <span className="text-gray-400 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => { setFormData({ ...formData, email: e.target.value }); setFormErrors({ ...formErrors, email: '' }); }}
                    placeholder="member@email.com"
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-[13px] outline-none transition-all ${
                      formErrors.email ? 'border-red-500 bg-red-50/40' : 'border-gray-200 focus:border-[#5301ab]'
                    }`}
                  />
                  {formErrors.email && <p className="text-red-500 text-[11px] font-semibold mt-1">{formErrors.email}</p>}
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                  Location <span className="text-gray-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  placeholder="e.g. Chennai, Tamil Nadu"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:border-[#5301ab] text-[13px] outline-none transition-all"
                />
              </div>

              {formErrors.submit && (
                <div className="bg-red-50 text-red-600 p-3 rounded-xl text-[12px] font-semibold text-center">
                  {formErrors.submit}
                </div>
              )}

              <div className="flex justify-end gap-2.5 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => { setIsModalOpen(false); setFormErrors({}); }}
                  className="px-4 py-2.5 rounded-xl text-[13px] font-bold text-gray-600 hover:bg-gray-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#5301ab] hover:bg-[#43008a] disabled:opacity-60 text-white text-[13px] font-bold shadow-md shadow-[#5301ab]/20 transition-all"
                >
                  {submitting ? <FiLoader className="w-4 h-4 animate-spin" /> : <FiCheckCircle className="w-4 h-4" />}
                  {submitting ? 'Saving...' : editingId ? 'Update Dependent' : 'Save Dependent'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 1. PREMIUM HERO BANNER */}
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#5301ab] via-[#6610c7] to-[#3c007d] text-white p-6 sm:p-8 lg:p-9 shadow-[0_14px_38px_-12px_rgba(83,1,171,0.45)]">
        <div className="pointer-events-none absolute -top-24 -right-20 w-80 h-80 rounded-full bg-[#fd5800]/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/4 w-72 h-72 rounded-full bg-purple-400/20 blur-3xl" />

        <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-6">
          <div className="space-y-3 max-w-xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/15 text-[11px] font-bold tracking-wide">
              <FiShield className="w-3.5 h-3.5 text-orange-300" />
              <span>Family Care Hub • Up to 10 Dependents Covered</span>
            </div>

            <h1 className="font-heading text-2xl sm:text-3xl lg:text-[34px] font-extrabold tracking-tight leading-tight">
              Family & Dependents
            </h1>
            <p className="text-[14px] text-purple-100/90 font-medium leading-relaxed">
              Manage your family members, book consultations on their behalf, and access all medical reports in one place.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={openAddModal}
                disabled={dependents.length >= 10}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#fd5800] hover:bg-[#e55000] disabled:opacity-60 text-white text-[13px] font-bold shadow-lg shadow-[#fd5800]/30 transition-all"
              >
                <FiPlus className="w-4 h-4" /> Add Dependent
              </button>
              <button
                onClick={() => handleNavigateToServices()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white text-[13px] font-semibold backdrop-blur-md transition-all"
              >
                Book Family Service
              </button>
            </div>
          </div>

          {/* Right Glassmorphic Family Summary Card */}
          <div className="bg-white/10 backdrop-blur-xl rounded-2xl p-5 border border-white/15 w-full xl:w-auto xl:min-w-[360px]">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center">
                  <FiUsers className="w-4 h-4 text-orange-300" />
                </div>
                <span className="text-[13px] font-bold tracking-wide">Family Overview</span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-400/20 text-emerald-300 text-[10px] font-bold">
                Active Plan
              </span>
            </div>

            <div className="grid grid-cols-3 divide-x divide-white/15">
              <div className="pr-3">
                <p className="text-[11px] font-medium text-purple-200">Members</p>
                <p className="font-heading text-2xl font-extrabold mt-1 leading-none">
                  {dependents.length}<span className="text-sm text-purple-200/80 font-bold">/10</span>
                </p>
              </div>
              <div className="px-4">
                <p className="text-[11px] font-medium text-purple-200">Bookings</p>
                <p className="font-heading text-2xl font-extrabold mt-1 leading-none">0</p>
              </div>
              <div className="pl-4">
                <p className="text-[11px] font-medium text-purple-200">Reports</p>
                <p className="font-heading text-2xl font-extrabold text-emerald-300 mt-1 leading-none">0</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* API Error Banner */}
      {apiError && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-5 py-3.5 rounded-2xl text-[13px] font-semibold flex items-center justify-between">
          <span>{apiError}</span>
          <button onClick={fetchDependents} className="underline font-bold">Retry</button>
        </div>
      )}

      {/* 2. MAIN WORKSPACE */}
      {loading ? (
        <div className="bg-white rounded-[2rem] border border-gray-100 p-12 flex flex-col items-center justify-center gap-3 shadow-xs">
          <FiLoader className="w-7 h-7 text-[#5301ab] animate-spin" />
          <p className="text-[13px] font-semibold text-gray-500">Loading family members...</p>
        </div>
      ) : dependents.length === 0 ? (
        <div className="bg-white rounded-[2rem] border border-gray-100 shadow-[0_6px_24px_-12px_rgba(0,0,0,0.06)] p-12 text-center space-y-4">
          <div className="w-16 h-16 rounded-3xl bg-purple-50 text-[#5301ab] flex items-center justify-center mx-auto">
            <FiUsers className="w-8 h-8" />
          </div>
          <div className="max-w-md mx-auto space-y-1.5">
            <h2 className="font-heading text-xl font-extrabold text-gray-900">No Family Members Added Yet</h2>
            <p className="text-[13px] text-gray-500 font-medium">
              Add your spouse, children, or parents to easily book consultations, lab tests, and manage their health records.
            </p>
          </div>
          <button
            onClick={openAddModal}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#5301ab] hover:bg-[#43008a] text-white text-[13px] font-bold shadow-md shadow-[#5301ab]/20 transition-all"
          >
            <FiPlus className="w-4 h-4" /> Add Your First Dependent
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* LEFT SIDEBAR: Family Members Selector */}
          <div className="xl:col-span-3 bg-white rounded-[2rem] border border-gray-100 shadow-[0_6px_24px_-12px_rgba(0,0,0,0.06)] p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between px-1">
              <h2 className="font-heading text-[15px] font-extrabold text-gray-900">Family Members</h2>
              <span className="text-[11px] font-bold text-[#5301ab] bg-purple-50 px-2.5 py-0.5 rounded-full">
                {dependents.length} Added
              </span>
            </div>

            <div className="space-y-2">
              {dependents.map((member) => {
                const isSelected = selectedMember && member.id === selectedMember.id;
                return (
                  <button
                    key={member.id}
                    onClick={() => setSelectedId(member.id)}
                    className={`w-full flex items-center justify-between p-3 rounded-2xl border text-left transition-all ${
                      isSelected
                        ? 'bg-gradient-to-r from-[#f5f3ff] to-[#faf8ff] border-[#5301ab]/45 shadow-sm'
                        : 'bg-white border-transparent hover:bg-gray-50 hover:border-gray-100'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {member.avatar ? (
                        <img
                          src={member.avatar}
                          alt={member.name}
                          className={`w-11 h-11 rounded-full object-cover shrink-0 border-2 ${
                            isSelected ? 'border-[#5301ab]' : 'border-gray-100'
                          }`}
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-full bg-purple-100 text-[#5301ab] font-bold text-sm flex items-center justify-center shrink-0">
                          {member.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className={`text-[13px] font-bold truncate ${isSelected ? 'text-[#5301ab]' : 'text-gray-900'}`}>
                          {member.name}
                        </p>
                        <p className="text-[11px] font-medium text-gray-500 mt-0.5 truncate">
                          {member.relation} • {member.age} yrs
                        </p>
                      </div>
                    </div>
                    <FiChevronRight className={`w-4 h-4 shrink-0 transition-transform ${isSelected ? 'text-[#5301ab] translate-x-0.5' : 'text-gray-400'}`} />
                  </button>
                );
              })}
            </div>

            <button
              onClick={openAddModal}
              disabled={dependents.length >= 10}
              className="w-full py-3 px-4 rounded-full bg-[#5301ab] hover:bg-[#43008a] disabled:opacity-50 text-white text-[12px] font-bold flex items-center justify-center gap-2 shadow-md shadow-[#5301ab]/20 transition-all"
            >
              <FiPlus className="w-4 h-4" /> Add New Member
            </button>
          </div>

          {/* RIGHT MAIN CONTENT */}
          {selectedMember && (
            <div className="xl:col-span-9 space-y-6">
              {/* Selected Member Profile + Quick Actions + Tabs */}
              <div className="bg-white rounded-[2rem] border border-gray-100 shadow-[0_6px_24px_-12px_rgba(0,0,0,0.06)] overflow-hidden">
                <div className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  {/* Profile Info */}
                  <div className="flex items-center gap-4">
                    <div className="relative shrink-0">
                      {selectedMember.avatar ? (
                        <img
                          src={selectedMember.avatar}
                          alt={selectedMember.name}
                          className="w-20 h-20 rounded-full object-cover border-2 border-[#5301ab]/25 shadow-sm"
                        />
                      ) : (
                        <div className="w-20 h-20 rounded-full bg-purple-100 text-[#5301ab] font-extrabold text-2xl flex items-center justify-center border-2 border-purple-200">
                          {selectedMember.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <button
                        onClick={() => openEditModal(selectedMember)}
                        title="Edit Dependent"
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
                        <span className="px-3 py-0.5 rounded-full text-[11px] font-bold bg-purple-50 text-[#5301ab] border border-purple-100">
                          {selectedMember.relation}
                        </span>
                        {selectedMember.bloodGroup && (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-600 border border-rose-100">
                            {selectedMember.bloodGroup}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-2.5 text-[12px] font-semibold text-gray-600">
                        <span className="inline-flex items-center gap-1.5">
                          <FiCalendar className="w-3.5 h-3.5 text-[#5301ab]" /> {selectedMember.age} Years
                        </span>
                        <span className="text-gray-300 hidden sm:inline">•</span>
                        <span className="inline-flex items-center gap-1.5">
                          <FiUser className="w-3.5 h-3.5 text-[#5301ab]" /> {selectedMember.gender}
                        </span>
                        <span className="text-gray-300 hidden sm:inline">•</span>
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
                        onClick={() => handleNavigateToServices(action.serviceId)}
                        className="flex flex-col items-center justify-center text-center p-3 rounded-2xl bg-gray-50/80 hover:bg-white border border-gray-100 hover:border-[#5301ab]/30 hover:shadow-sm transition-all group min-w-[82px]"
                      >
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-1.5 ${action.iconBg} ${action.color} group-hover:scale-105 transition-transform`}>
                          {action.icon}
                        </div>
                        <span className="text-[11px] font-bold text-gray-700 group-hover:text-[#5301ab] leading-tight">
                          {action.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Sub-Navigation Tabs */}
                <div className="px-6 border-t border-gray-100 flex items-center justify-between gap-4 overflow-x-auto [&::-webkit-scrollbar]:hidden">
                  <div className="flex items-center gap-2 sm:gap-4">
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
                          className={`relative flex items-center gap-2 px-3 py-4 text-[13px] font-bold whitespace-nowrap transition-colors ${
                            isActive ? 'text-[#5301ab]' : 'text-gray-500 hover:text-gray-900'
                          }`}
                        >
                          {tab.icon}
                          <span>{tab.label}</span>
                          {isActive && (
                            <span className="absolute bottom-0 left-2 right-2 h-0.5 bg-gradient-to-r from-[#5301ab] to-[#fd5800] rounded-full" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    onClick={() => handleDeleteDependent(selectedMember.id)}
                    className="inline-flex items-center gap-1.5 text-[12px] font-bold text-red-500 hover:text-red-700 whitespace-nowrap py-2"
                  >
                    <FiTrash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                </div>
              </div>

              {/* TAB CONTENT: OVERVIEW */}
              {activeTab === 'overview' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 animate-in fade-in duration-300">
                  <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-[0_6px_24px_-12px_rgba(0,0,0,0.06)] flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-purple-50 text-[#5301ab] flex items-center justify-center">
                      <FiCalendar className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Total Bookings</p>
                      <p className="font-heading text-2xl font-extrabold text-gray-900">0</p>
                    </div>
                  </div>

                  <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-[0_6px_24px_-12px_rgba(0,0,0,0.06)] flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
                      <FiFileText className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Health Reports</p>
                      <p className="font-heading text-2xl font-extrabold text-gray-900">0</p>
                    </div>
                  </div>

                  <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-[0_6px_24px_-12px_rgba(0,0,0,0.06)] flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center">
                      <FiHeart className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Blood Group</p>
                      <p className="font-heading text-2xl font-extrabold text-gray-900">
                        {selectedMember.bloodGroup || '—'}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB CONTENT: BOOKING HISTORY */}
              {activeTab === 'bookings' && (
                <div className="bg-white rounded-[2rem] border border-gray-100 shadow-[0_6px_24px_-12px_rgba(0,0,0,0.06)] p-8 text-center space-y-3 animate-in fade-in duration-300">
                  <div className="w-12 h-12 rounded-2xl bg-purple-50 text-[#5301ab] flex items-center justify-center mx-auto">
                    <FiCalendar className="w-5 h-5" />
                  </div>
                  <h3 className="font-heading text-[16px] font-extrabold text-gray-900">
                    No Bookings Yet for {selectedMember.name}
                  </h3>
                  <p className="text-[12px] text-gray-500 font-medium max-w-sm mx-auto">
                    Services booked for {selectedMember.name} will appear here automatically.
                  </p>
                  <button
                    onClick={() => handleNavigateToServices()}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#5301ab] hover:bg-[#43008a] text-white text-[12px] font-bold shadow-sm transition-all"
                  >
                    Book a Service
                  </button>
                </div>
              )}

              {/* TAB CONTENT: REPORTS */}
              {activeTab === 'reports' && (
                <div className="bg-white rounded-[2rem] border border-gray-100 shadow-[0_6px_24px_-12px_rgba(0,0,0,0.06)] p-8 text-center space-y-3 animate-in fade-in duration-300">
                  <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                    <FiDownload className="w-5 h-5" />
                  </div>
                  <h3 className="font-heading text-[16px] font-extrabold text-gray-900">
                    No Medical Reports Available
                  </h3>
                  <p className="text-[12px] text-gray-500 font-medium max-w-sm mx-auto">
                    Lab results and consultation summaries for {selectedMember.name} will be stored here.
                  </p>
                </div>
              )}

              {/* TAB CONTENT: PROFILE & DETAILS */}
              {activeTab === 'profile' && (
                <div className="bg-white rounded-[2rem] border border-gray-100 shadow-[0_6px_24px_-12px_rgba(0,0,0,0.06)] p-6 animate-in fade-in duration-300">
                  <div className="flex items-center justify-between mb-5">
                    <h3 className="font-heading text-[16px] font-extrabold text-gray-900">Personal Details</h3>
                    <button
                      onClick={() => openEditModal(selectedMember)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-purple-50 hover:bg-[#5301ab] text-[#5301ab] hover:text-white text-[12px] font-bold transition-all"
                    >
                      <FiEdit2 className="w-3.5 h-3.5" /> Edit Details
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-2xl bg-gray-50/80 border border-gray-100 flex items-center gap-3.5">
                      <div className="w-9 h-9 rounded-xl bg-purple-50 text-[#5301ab] flex items-center justify-center shrink-0">
                        <FiUser className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase text-gray-400">Full Name</p>
                        <p className="text-[13px] font-bold text-gray-900">{selectedMember.name}</p>
                      </div>
                    </div>
                    <div className="p-4 rounded-2xl bg-gray-50/80 border border-gray-100 flex items-center gap-3.5">
                      <div className="w-9 h-9 rounded-xl bg-purple-50 text-[#5301ab] flex items-center justify-center shrink-0">
                        <FiMail className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase text-gray-400">Email Address</p>
                        <p className="text-[13px] font-bold text-gray-900">{selectedMember.email || 'Not provided'}</p>
                      </div>
                    </div>
                    <div className="p-4 rounded-2xl bg-gray-50/80 border border-gray-100 flex items-center gap-3.5">
                      <div className="w-9 h-9 rounded-xl bg-purple-50 text-[#5301ab] flex items-center justify-center shrink-0">
                        <FiPhone className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase text-gray-400">Phone Number</p>
                        <p className="text-[13px] font-bold text-gray-900">{selectedMember.phone}</p>
                      </div>
                    </div>
                    <div className="p-4 rounded-2xl bg-gray-50/80 border border-gray-100 flex items-center gap-3.5">
                      <div className="w-9 h-9 rounded-xl bg-purple-50 text-[#5301ab] flex items-center justify-center shrink-0">
                        <FiMapPin className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase text-gray-400">Location</p>
                        <p className="text-[13px] font-bold text-gray-900">{selectedMember.location || 'Not provided'}</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default UserDependentsCom;