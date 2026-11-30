import type { Permissions } from './auth';

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  phone?: string;
  role: string;
  status: string;
  last_login?: string;
  permissions: Permissions;
}

export interface ActivityItem {
  id: number;
  admin_name: string;
  action: string;
  role: string;
  created_at: string;
}

export interface Broker {
  id: number;
  name: string;
  spoc_name: string;
  email: string;
  contact: string;
  location: string;
  pincode: string;
  irdia_number: string;
  logo_url?: string | null;
  status: string;
  policies_sold: number;
  corporates_count: number;
  total_users: number;
  total_premium: string;
  created_at: string;
  permissions: Permissions;
}

export interface Corporate {
  id: number;
  name: string;
  spoc_name: string;
  email: string;
  contact: string;
  location: string;
  employee_count: string;
  broker_assigned: string;
  logo_url?: string | null;
  status: string;
  premium: string;
  created_at: string;
  permissions: Permissions;
}

export interface UserData {
    id: number;
    name: string;
    employee_id?: string;
    email: string;
    phone: string;
    dependent_type: string;
    location: string;
    pincode: string;
    type: string;
    organization: string;
    status: string;
    created_at: string;
    dependents: number;
    permissions: Permissions;
}

type EditableAccount<T> = Pick<T, Extract<keyof T, 'name' | 'email' | 'status'>> & {
    password?: string;
    permissions?: Permissions;
};

export type AdminInput = EditableAccount<AdminUser> & Pick<AdminUser, 'phone' | 'role'>;
export type BrokerInput = EditableAccount<Broker> & Pick<Broker,
    'spoc_name' | 'contact' | 'location' | 'pincode' | 'irdia_number' | 'logo_url'>;
export type CorporateInput = EditableAccount<Corporate> & Pick<Corporate,
    'spoc_name' | 'contact' | 'location' | 'employee_count' | 'logo_url'>;
export type UserInput = EditableAccount<UserData> & Pick<UserData,
    'employee_id' | 'phone' | 'dependent_type' | 'location' | 'pincode'>;
