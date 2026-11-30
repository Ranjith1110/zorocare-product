import SurfaceDialog from '../common/SurfaceDialog';
import { useState, useEffect, useCallback } from 'react';
import type { FC, ReactNode } from 'react';
import {
  FiShield, FiUsers, FiFileText,
  FiSearch, FiFilter, FiDownload, FiEye, FiEdit2, FiPlus, FiArrowUpRight,
  FiXCircle, FiUploadCloud, FiClock, FiArrowLeft, FiCheckCircle, FiHeart,
  FiGrid, FiActivity, FiFolder, FiSmile, FiKey, FiShare2, FiCopy, FiCheck, FiX, FiTrash2
} from 'react-icons/fi';
import { TbBuildingCommunity } from "react-icons/tb";

import Button from '../common/Button';
import Input from '../common/Input';
import ToggleSwitch from '../common/ToggleSwitch';

import type { Corporate } from '../../types/accounts';
import { corporates as accountService } from '../../services/accountService';
import { errorMessage, knownPermissions, setPermissionsTo, readLogo } from '../../utils/accountForm';

interface KPI {
  title: string;
  value: string;
  subtitle: string;
  trend?: string;
  icon: ReactNode;
  color: string;
  bg: string;
}

interface Employee {
  id: string;
  name: string;
  email: string;
  department: string;
  designation: string;
  status: string;
}

interface UploadHistory {
  id: string;
  date: string;
  time: string;
  file: string;
  total: number;
  success: number;
  failed: number;
  user: string;
}

interface CredentialShareModalData {
  name: string;
  email: string;
  password?: string;
  loginUrl: string;
}

const defaultPermissions = {
  viewDashboard: true,
  createCorporate: true,
  listCorporates: true,
  uploadUser: true,
  allUsers: true,
  sponsoredServices: true,
  healthcheckups: true,
  wellnessServices: true,
  carePrograms: true,
  dental: true,
  eye: true,
  optical: true,
  ambulance: true,
  subscription: true
};

const SuperAdminCorporateHubCom: FC = () => {
  const [viewMode, setViewMode] = useState<'list' | 'create' | 'edit' | 'employees'>('list');
  const [corporates, setCorporates] = useState<Corporate[]>([]);
  const [editData, setEditData] = useState<Corporate | null>(null);
  const [employeeTab, setEmployeeTab] = useState<'employees' | 'bulk' | 'history'>('employees');

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Logo Upload State
  const [logoBase64, setLogoBase64] = useState<string | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  // Validation & Sharing
  const [validationErrors, setValidationErrors] = useState<{ [key: string]: string }>({});
  const [shareData, setShareData] = useState<CredentialShareModalData | null>(null);
  const [copied, setCopied] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    spoc_name: '',
    email: '',
    contact: '',
    location: '',
    employee_count: '',
    password: '',
    confirmPassword: '',
    status: 'Active'
  });
  const [permissions, setPermissions] = useState(defaultPermissions);
  const [editId, setEditId] = useState<number | null>(null);


  const fetchCorporates = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    try {

      const data = await accountService.list(signal);
      if (!signal?.aborted && data.success) {
        setCorporates(data.data);
      }
    } catch (err) {
      if (!signal?.aborted) setError(errorMessage(err, 'Failed to fetch corporates:'));
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (viewMode !== 'list') return;
    const controller = new AbortController();
    queueMicrotask(() => {
      if (controller.signal.aborted) return;
      void fetchCorporates(controller.signal);
    });
    return () => controller.abort();
  }, [viewMode, fetchCorporates]);

  const resetFormState = () => {
    setFormData({
      name: '', spoc_name: '', email: '', contact: '', location: '',
      employee_count: '', password: '', confirmPassword: '', status: 'Active'
    });
    setPermissions(defaultPermissions);
    setError('');
    setValidationErrors({});
    setLogoBase64(null);
    setLogoPreview(null);
  };

  const handleOnboardClick = () => {
    setEditId(null);
    resetFormState();
    setViewMode('create');
  };

  const handleEditClick = (corp: Corporate) => {
    setEditId(corp.id);
    setFormData({
      name: corp.name,
      spoc_name: corp.spoc_name || '',
      email: corp.email,
      contact: corp.contact || '',
      location: corp.location || '',
      employee_count: corp.employee_count || '',
      password: '',
      confirmPassword: '',
      status: corp.status || 'Active'
    });
    setPermissions(knownPermissions(defaultPermissions, corp.permissions));
    setError('');
    setValidationErrors({});
    setLogoPreview(corp.logo_url || null);
    setLogoBase64(null);
    setViewMode('edit');
  };

  const handleManageEmployees = (corp: Corporate) => {
    setEditData(corp);
    setEmployeeTab('employees');
    setViewMode('employees');
  };

  const handleCancel = () => {
    setViewMode('list');
    setEditData(null);
    resetFormState();
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this corporate?')) return;
    try {
      const data = await accountService.remove(id);
      if (data.success) {
        setSuccessMsg('Corporate deleted successfully!');
        setTimeout(() => setSuccessMsg(''), 5000);
        fetchCorporates();
      }
    } catch (err) {
      setError(errorMessage(err, 'Failed to delete corporate:'));
    }
  };

  const handleLogoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const logo = await readLogo(file);
      setLogoBase64(logo);
      setLogoPreview(logo);
      setError('');
    } catch (failure) {
      setError(errorMessage(failure, 'Unable to read the logo.'));
    }
  };

  const validateForm = () => {
    const errors: { [key: string]: string } = {};
    let isValid = true;

    if (!formData.name) { errors.name = 'Corporate Name is mandatory'; isValid = false; }
    if (!formData.spoc_name) { errors.spoc_name = 'SPOC Name is mandatory'; isValid = false; }
    if (!formData.email) { errors.email = 'Email Address is mandatory'; isValid = false; }
    if (!formData.contact) { errors.contact = 'Mobile Number is mandatory'; isValid = false; }
    if (!formData.location) { errors.location = 'Location is mandatory'; isValid = false; }
    if (!formData.employee_count) { errors.employee_count = 'Employee count is mandatory'; isValid = false; }

    if (viewMode === 'create' && !formData.password) {
      errors.password = 'Initial Password is required';
      isValid = false;
    }

    if (formData.password && formData.password !== formData.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
      isValid = false;
    }

    setValidationErrors(errors);
    return isValid;
  };

  const clearError = (field: string) => {
    if (validationErrors[field]) {
      setValidationErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!validateForm()) return;

    setSaving(true);
    try {
      const payload = {
        name: formData.name,
        spoc_name: formData.spoc_name,
        email: formData.email,
        contact: formData.contact,
        location: formData.location,
        employee_count: formData.employee_count,
        password: formData.password || undefined,
        status: formData.status,
        permissions,
        logo_url: logoBase64 ?? undefined
      };

      const data = await accountService.save(payload, viewMode === 'edit' ? editId : null);

      if (data.success) {
        setSuccessMsg(viewMode === 'create' ? 'Corporate onboarded successfully!' : 'Corporate updated successfully!');
        setTimeout(() => setSuccessMsg(''), 5000);

        if (viewMode === 'create') {
          setShareData({
            name: formData.name,
            email: formData.email,
            password: formData.password,
            loginUrl: `${window.location.origin}/login`
          });
        }
        setViewMode('list');
      } else {
        setError(data.message || 'Server returned an error');
      }
    } catch (err) {
      setError(errorMessage(err, 'Server connection failed. Please try again later.'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = (key: keyof typeof defaultPermissions, value: boolean) => {
    setPermissions((prev) => ({ ...prev, [key]: value }));
  };

  const setAllPermissions = (value: boolean) => {
    setPermissions(setPermissionsTo(defaultPermissions, value));
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShareExisting = (corp: Corporate) => {
    setShareData({
      name: corp.name,
      email: corp.email,
      loginUrl: `${window.location.origin}/login`
    });
  };

  const filteredCorporates = corporates.filter((c) =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.contact.includes(searchQuery)
  );

  const kpiData: KPI[] = [
    { title: 'Total Corporates', value: corporates.length.toString(), subtitle: 'All registered corporates', icon: <TbBuildingCommunity className="w-6 h-6" />, color: 'text-purple-600', bg: 'bg-purple-100' },
    { title: 'Active Corporates', value: corporates.filter(c => c.status === 'Active').length.toString(), subtitle: 'Operating normally', icon: <FiShield className="w-6 h-6" />, color: 'text-emerald-500', bg: 'bg-emerald-50' },
    { title: 'Employees Covered', value: corporates.reduce((acc, c) => acc + parseInt(c.employee_count || '0'), 0).toString(), subtitle: 'Across all clients', icon: <FiUsers className="w-6 h-6" />, color: 'text-orange-500', bg: 'bg-orange-50' },
    { title: 'Total Premium', value: '₹12.85 Cr', subtitle: 'Platform generated', icon: <FiFileText className="w-6 h-6" />, color: 'text-blue-500', bg: 'bg-blue-50' }
  ];

  // Dummy data for employee table view
  const employeesData: Employee[] = [
    { id: 'TI-EMP-1001', name: 'Arjun Nair', email: 'arjun.nair@techinnovators.com', department: 'Engineering', designation: 'Sr. Developer', status: 'Active' },
    { id: 'TI-EMP-1002', name: 'Sneha Reddy', email: 'sneha.reddy@techinnovators.com', department: 'Marketing', designation: 'Marketing Manager', status: 'Active' },
    { id: 'TI-EMP-1003', name: 'Vikram Singh', email: 'vikram.singh@techinnovators.com', department: 'Finance', designation: 'Finance Executive', status: 'Active' },
  ];

  const uploadHistoryData: UploadHistory[] = [
    { id: 'UPL-001', date: '15 May 2024', time: '10:30 AM', file: 'employees_batch1.csv', total: 50, success: 48, failed: 2, user: 'Admin' },
    { id: 'UPL-002', date: '10 May 2024', time: '02:15 PM', file: 'new_hires_may.xlsx', total: 12, success: 12, failed: 0, user: 'Admin' },
  ];

  return (
    <div className="w-full space-y-4 animate-in fade-in duration-150 pb-10">

      {/* Global Success Alert */}
      {successMsg && (
        <div className="bg-emerald-50 text-emerald-700 px-4 py-4 rounded-lg flex items-center justify-between border border-emerald-100 shadow-sm animate-in slide-in-from-top-4 fade-in duration-300">
          <div className="flex items-center gap-3">
            <FiCheckCircle className="w-5 h-5 text-emerald-500" />
            <span className="text-[13px] font-bold">{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg('')} className="text-emerald-400 hover:text-emerald-600 transition-colors">
            <FiX className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Share Credentials Modal */}
      {shareData && (
        <SurfaceDialog name="Share login details" onDismiss={() => setShareData(null)}>
          <div className="bg-app-surface rounded-lg p-4 sm:p-4 max-w-lg w-full shadow-sm border border-app-divider space-y-4 animate-in zoom-in-95 duration-200 relative">
            <button type="button" aria-label="Close login details" onClick={() => setShareData(null)} className="absolute top-5 right-5 p-2 rounded-full text-app-muted hover:text-app-secondary hover:bg-app-subtle transition-colors">
              <FiX className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-lg bg-purple-100 text-app-link flex items-center justify-center shrink-0"><FiKey className="w-6 h-6" /></div>
              <div>
                <h3 className="text-[18px] font-bold text-app-text leading-tight">Corporate Login Credentials</h3>
                <p className="text-[12px] text-app-muted mt-0.5">Share these details with {shareData.name}</p>
              </div>
            </div>
            <div className="bg-app-subtle p-4 rounded-lg border border-app-border space-y-3 font-mono text-[13px]">
              <div><span className="text-[10px] uppercase font-bold text-app-muted block tracking-wider font-sans">Login Portal URL</span><span className="font-bold text-app-link break-all">{shareData.loginUrl}</span></div>
              <div><span className="text-[10px] uppercase font-bold text-app-muted block tracking-wider font-sans">Registered Email</span><span className="font-bold text-app-text">{shareData.email}</span></div>
              {shareData.password ? (
                <div><span className="text-[10px] uppercase font-bold text-app-muted block tracking-wider font-sans">Temporary Password</span><span className="font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">{shareData.password}</span></div>
              ) : (
                <div className="text-[11px] text-app-muted font-sans italic">Password is encrypted. If forgotten, reset via Edit Corporate.</div>
              )}
            </div>
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Button
                variant="primary"
                onClick={() => {
                  const message = `*Zorocare Corporate Access*\n\nLogin URL: ${shareData.loginUrl}\nEmail: ${shareData.email}${shareData.password ? `\nPassword: ${shareData.password}` : ''}\n\nPlease log in and update your password.`;
                  copyToClipboard(message);
                }}
                className="w-full flex items-center justify-center gap-2 !py-3"
              >
                {copied ? <FiCheck className="w-4 h-4 text-emerald-300" /> : <FiCopy className="w-4 h-4" />}
                {copied ? 'Copied to Clipboard!' : 'Copy Credentials Message'}
              </Button>
            </div>
          </div>
        </SurfaceDialog>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl font-bold text-app-text leading-tight">Corporate Management</h2>
          <p className="text-[13px] text-app-muted font-medium mt-1">Onboard and manage corporate clients, assign brokers and manage employees</p>
        </div>
        {viewMode === 'list' ? (
          <Button variant="primary" onClick={handleOnboardClick} className="w-full sm:w-auto" icon={<FiPlus className="w-4 h-4" />}>
            Onboard New Corporate
          </Button>
        ) : (
          <Button variant="neutral" onClick={handleCancel} className="w-full sm:w-auto" icon={<FiArrowLeft className="w-4 h-4" />}>
            Back to List
          </Button>
        )}
      </div>

      <div className="metric-grid grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-4">
        {kpiData.map((kpi, idx) => (
          <div key={idx} className="bg-app-surface p-4 xl:p-4 rounded-lg border border-app-divider shadow-none flex flex-col justify-center hover:shadow-sm transition-shadow">
            <div className="flex items-start gap-4">
              <div className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 ${kpi.bg} ${kpi.color}`}>
                {kpi.icon}
              </div>
              <div>
                <p className="text-[11px] font-bold text-app-muted mb-0.5">{kpi.title}</p>
                <h3 className="font-heading text-2xl font-bold text-app-text leading-none">{kpi.value}</h3>
                <div className="flex items-center gap-1 mt-1.5">
                  {kpi.trend && (
                    <span className="text-[10px] font-bold text-emerald-500 flex items-center">
                      <FiArrowUpRight className="w-3 h-3 mr-0.5" /> {kpi.trend}
                    </span>
                  )}
                  <p className="text-[10px] font-medium text-app-muted">{kpi.subtitle}</p>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {viewMode === 'list' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="xl:col-span-8 bg-app-surface rounded-lg border border-app-divider shadow-none overflow-hidden flex flex-col h-full">
            <div className="p-4 border-b border-app-divider flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h3 className="font-bold text-app-text text-lg">Corporate List</h3>
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
                <div className="w-full sm:w-[320px]">
                  <Input iconLeft={<FiSearch className="w-4 h-4 text-app-muted" />} placeholder="Search corporates..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} theme="purple" />
                </div>
                <Button variant="neutral" className="!py-2.5 shrink-0 flex-1 sm:flex-none" icon={<FiFilter className="w-4 h-4" />}>Filter</Button>
                <Button variant="neutral" className="!p-0 w-10 h-10 shrink-0" icon={<FiDownload className="w-4 h-4" />}>{null}</Button>
              </div>
            </div>

            <div className="w-full overflow-x-auto flex-1 scroll-smooth   [scrollbar-width:thin]">
              <table role="table" className="record-table w-full text-left border-collapse min-w-[900px]">
                <thead role="rowgroup">
                  <tr role="row" className="bg-app-subtle/50">
                    <th role="columnheader" scope="col" className="px-4 py-3.5 text-[11px] font-bold text-app-muted uppercase tracking-wider border-b border-app-divider">Corporate Name</th>
                    <th role="columnheader" scope="col" className="px-4 py-3.5 text-[11px] font-bold text-app-muted uppercase tracking-wider border-b border-app-divider">Contact Person</th>
                    <th role="columnheader" scope="col" className="px-4 py-3.5 text-[11px] font-bold text-app-muted uppercase tracking-wider border-b border-app-divider">Email</th>
                    <th role="columnheader" scope="col" className="px-4 py-3.5 text-[11px] font-bold text-app-muted uppercase tracking-wider border-b border-app-divider">Employees</th>
                    <th role="columnheader" scope="col" className="px-4 py-3.5 text-[11px] font-bold text-app-muted uppercase tracking-wider border-b border-app-divider">Broker Assigned</th>
                    <th role="columnheader" scope="col" className="px-4 py-3.5 text-[11px] font-bold text-app-muted uppercase tracking-wider border-b border-app-divider">Status</th>
                    <th role="columnheader" scope="col" className="px-4 py-3.5 text-[11px] font-bold text-app-muted uppercase tracking-wider border-b border-app-divider text-center">Actions</th>
                  </tr>
                </thead>
                <tbody role="rowgroup" className="divide-y divide-app-divider">
                  {loading ? (
                    <tr role="row"><td role="cell" colSpan={7} className="text-center py-4 text-app-muted text-[13px]">Loading corporates...</td></tr>
                  ) : filteredCorporates.length === 0 ? (
                    <tr role="row"><td role="cell" colSpan={7} className="text-center py-4 text-app-muted text-[13px]">No corporates found.</td></tr>
                  ) : filteredCorporates.map((corp) => (
                    <tr role="row" key={corp.id} className="hover:bg-app-subtle/50 transition-colors">
                      <td role="cell" data-label="Corporate Name" className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          {corp.logo_url && corp.logo_url !== '' ? (
                            <img src={corp.logo_url} alt={corp.name} className="w-8 h-8 rounded-full object-cover border border-app-border shrink-0" />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-purple-100 text-app-link font-bold flex items-center justify-center text-[12px] shrink-0">
                              {corp.name.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <span className="text-[13px] font-bold text-app-text">{corp.name}</span>
                        </div>
                      </td>
                      <td role="cell" data-label="Contact Person" className="px-4 py-3.5 whitespace-nowrap">
                        <p className="text-[13px] font-semibold text-app-text">{corp.spoc_name}</p>
                        <p className="text-[11px] text-app-muted">{corp.contact}</p>
                      </td>
                      <td role="cell" data-label="Email" className="px-4 py-3.5 whitespace-nowrap text-[12px] font-medium text-app-muted">{corp.email}</td>
                      <td role="cell" data-label="Employees" className="px-4 py-3.5 whitespace-nowrap text-[13px] font-semibold text-app-text">{corp.employee_count}</td>
                      <td role="cell" data-label="Broker Assigned" className="px-4 py-3.5 whitespace-nowrap">
                        <span className={`text-[12px] font-medium ${corp.broker_assigned === 'Not Assigned' ? 'text-red-500' : 'text-app-secondary'}`}>{corp.broker_assigned}</span>
                      </td>
                      <td role="cell" data-label="Status" className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className={`w-2 h-2 rounded-full ${corp.status === 'Active' ? 'bg-emerald-500' : 'bg-red-500'}`}></span>
                          <span className={`text-[12px] font-bold ${corp.status === 'Active' ? 'text-emerald-600' : 'text-red-600'}`}>{corp.status}</span>
                        </div>
                      </td>
                      <td role="cell" data-label="Actions" className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex items-center justify-center gap-2">
                          <Button variant="neutral" onClick={() => handleShareExisting(corp)} className="!p-0 w-7 h-7 text-app-muted hover:text-emerald-600" title="Share Credentials" icon={<FiShare2 className="w-3.5 h-3.5" />}>{null}</Button>
                          <Button variant="neutral" onClick={() => handleEditClick(corp)} className="!p-0 w-7 h-7 text-app-muted hover:text-app-link" title="Edit Corporate" icon={<FiEdit2 className="w-3.5 h-3.5" />}>{null}</Button>
                          <Button variant="neutral" onClick={() => handleDelete(corp.id)} className="!p-0 w-7 h-7 text-app-muted hover:text-red-500" title="Delete Corporate" icon={<FiTrash2 className="w-3.5 h-3.5" />}>{null}</Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="xl:col-span-4 bg-app-surface p-4 rounded-lg border border-app-divider shadow-none h-full flex flex-col">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-bold text-app-text text-[15px]">Corporate Details</h3>
            </div>
            {filteredCorporates.length > 0 ? (
              <>
                <div className="flex gap-4 mb-5">
                  {filteredCorporates[0].logo_url && filteredCorporates[0].logo_url !== '' ? (
                    <img src={filteredCorporates[0].logo_url} alt="Logo" className="w-16 h-16 rounded-lg object-cover border border-app-border shrink-0" />
                  ) : (
                    <div className="w-16 h-16 rounded-lg bg-purple-100 text-app-link font-bold text-2xl flex items-center justify-center shrink-0">
                      {filteredCorporates[0].name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <h4 className="font-bold text-app-text text-[16px] leading-tight">{filteredCorporates[0].name}</h4>
                    <p className="text-[12px] text-app-muted font-medium mt-1">{filteredCorporates[0].email}</p>
                    <p className="text-[12px] text-app-muted font-medium">{filteredCorporates[0].contact}</p>
                    <p className="text-[12px] text-app-muted font-medium">{filteredCorporates[0].location}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-y-4 gap-x-4 border-t border-b border-app-divider py-4 mb-5">
                  <div><p className="text-[10px] text-app-muted font-bold uppercase tracking-wider mb-1">Users (Employees)</p><p className="text-[14px] font-bold text-app-text">{filteredCorporates[0].employee_count}</p></div>
                  <div><p className="text-[10px] text-app-muted font-bold uppercase tracking-wider mb-1">Insurance Broker</p><p className="text-[12px] font-bold text-app-text truncate">{filteredCorporates[0].broker_assigned}</p></div>
                  <div><p className="text-[10px] text-app-muted font-bold uppercase tracking-wider mb-1">Onboarded On</p><p className="text-[13px] font-bold text-app-text">{new Date(filteredCorporates[0].created_at).toLocaleDateString()}</p></div>
                  <div className="col-span-2 bg-app-subtle rounded-xl p-3 mt-1 flex items-center justify-between border border-app-divider/50">
                    <p className="text-[11px] text-app-muted font-bold uppercase tracking-wider">Total Premium Generated</p>
                    <p className="text-[15px] font-bold text-app-link">{filteredCorporates[0].premium}</p>
                  </div>
                </div>

                <div className="space-y-3 mt-auto">
                  <h4 className="text-[11px] font-bold text-app-muted uppercase tracking-wider mb-2">Quick Actions</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <Button variant="neutral" onClick={() => handleEditClick(filteredCorporates[0])} icon={<FiEdit2 className="w-3.5 h-3.5 text-app-muted" />}>Edit Corporate</Button>
                    <Button variant="secondary" onClick={() => handleManageEmployees(filteredCorporates[0])} icon={<FiUsers className="w-3.5 h-3.5 text-app-link" />}>Manage Employees</Button>
                  </div>
                </div>
              </>
            ) : (
              <p className="text-[13px] text-app-muted text-center py-4">No corporate selected.</p>
            )}
          </div>
        </div>
      )}

      {(viewMode === 'create' || viewMode === 'edit') && (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start animate-in fade-in slide-in-from-right-8 duration-500">
          <div className="xl:col-span-5 bg-app-surface p-4 rounded-lg border border-app-divider shadow-none h-full flex flex-col">
            <div className="flex items-center gap-2 border-b border-app-divider pb-4 mb-5">
              <TbBuildingCommunity className="w-5 h-5 text-app-link" />
              <h3 className="font-bold text-app-text text-[15px]">
                {viewMode === 'edit' ? 'Edit Corporate Details' : 'Onboard New Corporate'}
              </h3>
            </div>

            {error && <div className="p-3 mb-4 bg-red-50 text-red-600 text-[12px] font-bold rounded-xl text-center">{error}</div>}

            <div className="flex flex-col gap-4 flex-1">
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-y-4">
                  <div>
                    <Input label="Corporate Name" required value={formData.name} onChange={(e) => { setFormData({ ...formData, name: e.target.value }); clearError('name'); }} placeholder="Enter corporate name" theme="purple" className={validationErrors.name ? '!border-red-500 bg-red-50 focus:!border-red-500 focus:!ring-red-500/20' : ''} />
                    {validationErrors.name && <p className="text-red-500 text-[10px] mt-1.5 font-bold pl-1 tracking-wide">{validationErrors.name}</p>}
                  </div>
                  <div>
                    <Input label="SPOC Person Name" required value={formData.spoc_name} onChange={(e) => { setFormData({ ...formData, spoc_name: e.target.value }); clearError('spoc_name'); }} placeholder="Manager/SPOC Name" theme="purple" className={validationErrors.spoc_name ? '!border-red-500 bg-red-50 focus:!border-red-500 focus:!ring-red-500/20' : ''} />
                    {validationErrors.spoc_name && <p className="text-red-500 text-[10px] mt-1.5 font-bold pl-1 tracking-wide">{validationErrors.spoc_name}</p>}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Input label="Email Address (Login ID)" type="email" required value={formData.email} onChange={(e) => { setFormData({ ...formData, email: e.target.value }); clearError('email'); }} placeholder="Enter email address" theme="purple" className={validationErrors.email ? '!border-red-500 bg-red-50 focus:!border-red-500 focus:!ring-red-500/20' : ''} />
                      {validationErrors.email && <p className="text-red-500 text-[10px] mt-1.5 font-bold pl-1 tracking-wide">{validationErrors.email}</p>}
                    </div>
                    <div>
                      <Input label="Mobile Number" type="tel" required value={formData.contact} onChange={(e) => { setFormData({ ...formData, contact: e.target.value }); clearError('contact'); }} prefix={<><span className="text-[13px]">🇮🇳</span><span className="text-[13px] font-semibold text-app-secondary">+91</span></>} placeholder="Contact number" theme="purple" className={validationErrors.contact ? '!border-red-500 bg-red-50 focus:!border-red-500 focus:!ring-red-500/20' : ''} />
                      {validationErrors.contact && <p className="text-red-500 text-[10px] mt-1.5 font-bold pl-1 tracking-wide">{validationErrors.contact}</p>}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Input label="Location" required value={formData.location} onChange={(e) => { setFormData({ ...formData, location: e.target.value }); clearError('location'); }} placeholder="City, State" theme="purple" className={validationErrors.location ? '!border-red-500 bg-red-50 focus:!border-red-500 focus:!ring-red-500/20' : ''} />
                      {validationErrors.location && <p className="text-red-500 text-[10px] mt-1.5 font-bold pl-1 tracking-wide">{validationErrors.location}</p>}
                    </div>
                    <div>
                      <Input label="Employee Count" type="number" required value={formData.employee_count} onChange={(e) => { setFormData({ ...formData, employee_count: e.target.value }); clearError('employee_count'); }} placeholder="Number of employees" theme="purple" className={validationErrors.employee_count ? '!border-red-500 bg-red-50 focus:!border-red-500 focus:!ring-red-500/20' : ''} />
                      {validationErrors.employee_count && <p className="text-red-500 text-[10px] mt-1.5 font-bold pl-1 tracking-wide">{validationErrors.employee_count}</p>}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[12px] font-semibold text-app-secondary">Account Status</label>
                    <div className="flex gap-4">
                      {['Active', 'Blocked'].map((status) => (
                        <label key={status} className="flex items-center gap-2 cursor-pointer mt-2">
                          <input type="radio" name="status" checked={formData.status === status} onChange={() => setFormData({ ...formData, status })} className="w-4 h-4 text-app-link focus:ring-[#5301ab] border-app-border" />
                          <span className="text-[13px] font-medium text-app-secondary">{status}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Input label={viewMode === 'create' ? 'Initial Password' : 'New Password (Optional)'} type="password" required={viewMode === 'create'} value={formData.password} onChange={(e) => { setFormData({ ...formData, password: e.target.value }); clearError('password'); }} placeholder="••••••••" theme="purple" className={validationErrors.password ? '!border-red-500 bg-red-50 focus:!border-red-500 focus:!ring-red-500/20' : ''} />
                      {validationErrors.password && <p className="text-red-500 text-[10px] mt-1.5 font-bold pl-1 tracking-wide">{validationErrors.password}</p>}
                    </div>
                    <div>
                      <Input label="Confirm Password" type="password" required={viewMode === 'create' || !!formData.password} value={formData.confirmPassword} onChange={(e) => { setFormData({ ...formData, confirmPassword: e.target.value }); clearError('confirmPassword'); }} placeholder="••••••••" theme="purple" className={validationErrors.confirmPassword ? '!border-red-500 bg-red-50 focus:!border-red-500 focus:!ring-red-500/20' : ''} />
                      {validationErrors.confirmPassword && <p className="text-red-500 text-[10px] mt-1.5 font-bold pl-1 tracking-wide">{validationErrors.confirmPassword}</p>}
                    </div>
                  </div>
                </div>
              </div>

              <div
                className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-app-border rounded-lg bg-app-subtle mt-2 hover:border-[#5301ab]/30 hover:bg-app-selected transition-colors cursor-pointer relative overflow-hidden group"
                onClick={() => document.getElementById('corporateLogoUpload')?.click()}
              >
                <input
                  type="file"
                  id="corporateLogoUpload"
                  accept="image/png,image/jpeg,image/gif,image/webp,image/avif"
                  className="hidden"
                  onChange={handleLogoUpload}
                />
                {logoPreview ? (
                  <img src={logoPreview} alt="Preview" className="h-16 w-auto object-contain mb-2 group-hover:scale-105 transition-transform" />
                ) : (
                  <FiUploadCloud className="w-6 h-6 text-app-muted mb-2 group-hover:text-app-link transition-colors" />
                )}
                <p className="text-[12px] text-app-muted font-medium group-hover:text-app-link transition-colors">{logoPreview ? 'Change Logo' : 'Upload Corporate Logo'}</p>
                <p className="text-[10px] text-app-muted mt-1">(Drag & Drop or Click to browse)</p>
              </div>

            </div>
          </div>

          <div className="xl:col-span-7 bg-app-surface p-4 rounded-lg border border-app-divider shadow-none h-full flex flex-col">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5 border-b border-app-divider pb-4">
              <div>
                <h3 className="font-bold text-app-text text-[15px]">Zorocare Corporate Hub Service Permissions</h3>
                <p className="text-[12px] text-app-muted font-medium mt-0.5">Enable or disable service permissions for this corporate</p>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[12px] font-semibold">
                <span className="text-app-muted">Quick Select:</span>
                <Button type="button" variant="secondary" onClick={() => setAllPermissions(true)} className="!px-3 !py-1.5 !text-[12px] !border-none !shadow-none !bg-app-selected hover:!bg-app-selected">All</Button>
                <Button type="button" variant="neutral" onClick={() => setAllPermissions(false)} className="!px-0 !py-0 !border-none !shadow-none !bg-transparent text-app-secondary hover:text-app-text">None</Button>
                <Button type="button" variant="neutral" onClick={() => setPermissions(defaultPermissions)} className="!px-0 !py-0 !border-none !shadow-none !bg-transparent text-app-link hover:text-app-link">Default</Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-4 flex-1">
              <div className="space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-2 font-bold text-app-text text-[13px] mb-2"><FiGrid className="w-4 h-4 text-app-link" /> Dashboard</div>
                  <div className="flex items-center justify-between pl-1"><span className="text-[12px] text-app-secondary font-medium">Dashboard</span><ToggleSwitch aria-label="Dashboard" checked={permissions.viewDashboard} onChange={(c) => handleToggle('viewDashboard', c)} theme="purple" /></div>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center gap-2 font-bold text-app-text text-[13px] mb-2"><FiUsers className="w-4 h-4 text-app-link" /> User Management</div>
                  <div className="flex items-center justify-between pl-1"><span className="text-[12px] text-app-secondary font-medium">Upload User</span><ToggleSwitch aria-label="Upload User" checked={permissions.uploadUser} onChange={(c) => handleToggle('uploadUser', c)} theme="purple" /></div>
                  <div className="flex items-center justify-between pl-1"><span className="text-[12px] text-app-secondary font-medium">All Users</span><ToggleSwitch aria-label="All Users" checked={permissions.allUsers} onChange={(c) => handleToggle('allUsers', c)} theme="purple" /></div>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center gap-2 font-bold text-app-text text-[13px] mb-2"><FiShield className="w-4 h-4 text-app-link" /> Sponsored Services</div>
                  <div className="flex items-center justify-between pl-1"><span className="text-[12px] text-app-secondary font-medium">Sponsored Services</span><ToggleSwitch aria-label="Sponsored Services" checked={permissions.sponsoredServices} onChange={(c) => handleToggle('sponsoredServices', c)} theme="purple" /></div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-2 font-bold text-app-text text-[13px] mb-2"><FiActivity className="w-4 h-4 text-app-link" /> Healthcheckups</div>
                  <div className="flex items-center justify-between pl-1"><span className="text-[12px] text-app-secondary font-medium">Healthcheckups</span><ToggleSwitch aria-label="Healthcheckups" checked={permissions.healthcheckups} onChange={(c) => handleToggle('healthcheckups', c)} theme="purple" /></div>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center gap-2 font-bold text-app-text text-[13px] mb-2"><FiHeart className="w-4 h-4 text-app-link" /> Wellness Services</div>
                  <div className="flex items-center justify-between pl-1"><span className="text-[12px] text-app-secondary font-medium">Wellness Services</span><ToggleSwitch aria-label="Wellness Services" checked={permissions.wellnessServices} onChange={(c) => handleToggle('wellnessServices', c)} theme="purple" /></div>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center gap-2 font-bold text-app-text text-[13px] mb-2"><FiFolder className="w-4 h-4 text-app-link" /> Care Programs</div>
                  <div className="flex items-center justify-between pl-1"><span className="text-[12px] text-app-secondary font-medium">Care Programs</span><ToggleSwitch aria-label="Care Programs" checked={permissions.carePrograms} onChange={(c) => handleToggle('carePrograms', c)} theme="purple" /></div>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center gap-2 font-bold text-app-text text-[13px] mb-2"><FiSmile className="w-4 h-4 text-app-link" /> Dental</div>
                  <div className="flex items-center justify-between pl-1"><span className="text-[12px] text-app-secondary font-medium">Dental</span><ToggleSwitch aria-label="Dental" checked={permissions.dental} onChange={(c) => handleToggle('dental', c)} theme="purple" /></div>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row justify-end gap-3 pt-6 mt-4 border-t border-app-divider">
              <Button type="button" variant="neutral" onClick={handleCancel} className="w-full sm:w-auto">Cancel</Button>
              <Button type="submit" variant="primary" disabled={saving} className="w-full sm:w-auto" icon={saving ? undefined : <FiCheckCircle className="w-4 h-4" />}>
                {saving ? 'Saving...' : (viewMode === 'edit' ? 'Save Changes' : 'Onboard & Generate Credentials')}
              </Button>
            </div>
          </div>
        </form>
      )}

      {viewMode === 'employees' && (
        <div className="w-full bg-app-surface p-4 rounded-lg border border-app-divider shadow-none flex flex-col animate-in fade-in slide-in-from-bottom-8 duration-500 min-h-[600px]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 border-b border-app-divider pb-5">
            <div>
              <h3 className="font-bold text-app-text text-[18px]">Employee Management</h3>
              <p className="text-[13px] text-app-link font-bold mt-1">{editData?.name}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="secondary" className="!border-[#5301ab] text-app-link hover:!bg-app-selected" icon={<FiPlus className="w-3.5 h-3.5" />}>Add Single Employee</Button>
              <Button variant="neutral" className="text-app-link" icon={<FiDownload className="w-3.5 h-3.5" />}>Download CSV Template</Button>
            </div>
          </div>

          <div className="flex items-center gap-4 border-b border-app-divider mb-5 overflow-x-auto   [scrollbar-width:thin]">
            <button onClick={() => setEmployeeTab('employees')} className={`flex items-center gap-2 font-bold text-[13px] pb-3 border-b-2 transition-colors whitespace-nowrap ${employeeTab === 'employees' ? 'text-app-link border-[#5301ab]' : 'text-app-muted border-transparent hover:text-app-text'}`}><FiUsers className="w-4 h-4" /> All Employees</button>
            <button onClick={() => setEmployeeTab('bulk')} className={`flex items-center gap-2 font-bold text-[13px] pb-3 border-b-2 transition-colors whitespace-nowrap ${employeeTab === 'bulk' ? 'text-app-link border-[#5301ab]' : 'text-app-muted border-transparent hover:text-app-text'}`}><FiUploadCloud className="w-4 h-4" /> Bulk Upload</button>
            <button onClick={() => setEmployeeTab('history')} className={`flex items-center gap-2 font-bold text-[13px] pb-3 border-b-2 transition-colors whitespace-nowrap ${employeeTab === 'history' ? 'text-app-link border-[#5301ab]' : 'text-app-muted border-transparent hover:text-app-text'}`}><FiClock className="w-4 h-4" /> Upload History</button>
          </div>

          {employeeTab === 'employees' && (
            <div className="flex flex-col flex-1 animate-in fade-in duration-300">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-4">
                <div className="w-full sm:w-[300px]">
                  <Input iconLeft={<FiSearch className="w-4 h-4 text-app-muted" />} placeholder="Search employee by name, ID or email..." theme="purple" />
                </div>
                <div className="flex items-center gap-3 w-full sm:w-auto">
                  <Button variant="neutral" className="shrink-0 flex-1 sm:flex-none" icon={<FiFilter className="w-4 h-4" />}>Filter</Button>
                </div>
              </div>

              <div role="region" tabIndex={0} aria-label="Scrollable records" className="w-full overflow-x-auto flex-1 scroll-smooth   [scrollbar-width:thin]">
                <table className="w-full text-left border-collapse min-w-[800px]">
                  <thead>
                    <tr className="bg-app-subtle/50">
                      <th className="px-4 py-3.5 text-[11px] font-bold text-app-muted uppercase tracking-wider border-b border-app-divider">Employee ID</th>
                      <th className="px-4 py-3.5 text-[11px] font-bold text-app-muted uppercase tracking-wider border-b border-app-divider">Name</th>
                      <th className="px-4 py-3.5 text-[11px] font-bold text-app-muted uppercase tracking-wider border-b border-app-divider">Email</th>
                      <th className="px-4 py-3.5 text-[11px] font-bold text-app-muted uppercase tracking-wider border-b border-app-divider">Department</th>
                      <th className="px-4 py-3.5 text-[11px] font-bold text-app-muted uppercase tracking-wider border-b border-app-divider">Designation</th>
                      <th className="px-4 py-3.5 text-[11px] font-bold text-app-muted uppercase tracking-wider border-b border-app-divider">Status</th>
                      <th className="px-4 py-3.5 text-[11px] font-bold text-app-muted uppercase tracking-wider border-b border-app-divider text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-app-divider">
                    {employeesData.map((emp, index) => (
                      <tr key={index} className="hover:bg-app-subtle/50 transition-colors">
                        <td className="px-4 py-3.5 whitespace-nowrap text-[12px] font-bold text-app-link">{emp.id}</td>
                        <td className="px-4 py-3.5 whitespace-nowrap text-[13px] font-bold text-app-text">{emp.name}</td>
                        <td className="px-4 py-3.5 whitespace-nowrap text-[12px] font-medium text-app-muted">{emp.email}</td>
                        <td className="px-4 py-3.5 whitespace-nowrap text-[12px] font-medium text-app-secondary">{emp.department}</td>
                        <td className="px-4 py-3.5 whitespace-nowrap text-[12px] font-medium text-app-secondary">{emp.designation}</td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span className="bg-emerald-50 text-emerald-600 px-2.5 py-1 rounded-md text-[10px] font-bold tracking-wide">{emp.status}</span>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="flex items-center justify-center gap-2.5">
                            <Button variant="neutral" className="!p-0 w-7 h-7 text-app-muted hover:text-app-link hover:border-[#5301ab]/30" icon={<FiEye className="w-3.5 h-3.5" />}>{null}</Button>
                            <Button variant="neutral" className="!p-0 w-7 h-7 text-app-muted hover:text-app-link hover:border-[#5301ab]/30" icon={<FiEdit2 className="w-3.5 h-3.5" />}>{null}</Button>
                            <Button variant="danger" className="!p-0 w-7 h-7 !bg-transparent !border-transparent hover:!bg-red-50 text-app-muted hover:text-red-500" icon={<FiXCircle className="w-4 h-4" />}>{null}</Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {employeeTab === 'bulk' && (
            <div className="flex flex-col items-center justify-center flex-1 py-4 animate-in fade-in duration-300">
              <div className="w-full max-w-2xl bg-app-subtle border-2 border-dashed border-app-border rounded-lg p-4 flex flex-col items-center justify-center text-center hover:bg-purple-50/50 hover:border-[#5301ab]/50 transition-colors cursor-pointer group">
                <div className="w-16 h-16 bg-app-surface rounded-full flex items-center justify-center shadow-sm mb-4 group-hover:scale-110 transition-transform"><FiUploadCloud className="w-8 h-8 text-app-link" /></div>
                <h3 className="text-[18px] font-bold text-app-text mb-2">Upload Employee Data File</h3>
                <p className="text-[13px] text-app-muted font-medium max-w-md mx-auto mb-5">Drag and drop your CSV or Excel file here, or click the button below to browse files from your computer. Ensure you use the standard template.</p>
                <Button variant="primary" className="!px-4 !py-3">Browse Files</Button>
              </div>
            </div>
          )}

          {employeeTab === 'history' && (
            <div className="flex flex-col flex-1 animate-in fade-in duration-300">
              <div role="region" tabIndex={0} aria-label="Scrollable records" className="w-full overflow-x-auto flex-1 scroll-smooth   [scrollbar-width:thin]">
                <table className="w-full text-left border-collapse min-w-[800px]">
                  <thead>
                    <tr className="bg-app-subtle/50">
                      <th className="px-4 py-3.5 text-[11px] font-bold text-app-muted uppercase tracking-wider border-b border-app-divider">Upload ID</th>
                      <th className="px-4 py-3.5 text-[11px] font-bold text-app-muted uppercase tracking-wider border-b border-app-divider">Date & Time</th>
                      <th className="px-4 py-3.5 text-[11px] font-bold text-app-muted uppercase tracking-wider border-b border-app-divider">File Name</th>
                      <th className="px-4 py-3.5 text-[11px] font-bold text-app-muted uppercase tracking-wider border-b border-app-divider text-center">Total Rows</th>
                      <th className="px-4 py-3.5 text-[11px] font-bold text-app-muted uppercase tracking-wider border-b border-app-divider text-center">Success</th>
                      <th className="px-4 py-3.5 text-[11px] font-bold text-app-muted uppercase tracking-wider border-b border-app-divider text-center">Failed</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-app-divider">
                    {uploadHistoryData.map((history, index) => (
                      <tr key={index} className="hover:bg-app-subtle/50 transition-colors">
                        <td className="px-4 py-3.5 whitespace-nowrap text-[12px] font-bold text-app-text">{history.id}</td>
                        <td className="px-4 py-3.5 whitespace-nowrap"><p className="text-[12px] font-semibold text-app-text">{history.date}</p></td>
                        <td className="px-4 py-3.5 whitespace-nowrap text-[12px] font-semibold text-app-link underline cursor-pointer">{history.file}</td>
                        <td className="px-4 py-3.5 whitespace-nowrap text-[13px] font-bold text-app-secondary text-center">{history.total}</td>
                        <td className="px-4 py-3.5 whitespace-nowrap text-[13px] font-bold text-emerald-600 text-center">{history.success}</td>
                        <td className="px-4 py-3.5 whitespace-nowrap text-center">{history.failed > 0 ? <span className="text-[13px] font-bold text-red-500">{history.failed}</span> : <span className="text-[13px] font-bold text-app-muted">0</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SuperAdminCorporateHubCom;