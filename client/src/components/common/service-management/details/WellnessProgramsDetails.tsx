import type { FC } from 'react';
import { FiCheckCircle, FiList, FiTrendingUp, FiUsers } from 'react-icons/fi';

import ProgramServiceDetails from './ProgramServiceDetails';
import type { ProgramServiceConfig } from './programServiceTypes';
import type { ServiceDetailProps } from '../serviceTypes';

const CONFIG: ProgramServiceConfig = {
  viewLabel: 'View Wellness Portal',
  kpis: [
    { title: 'Active Programs', value: null, trend: '+6%', icon: FiList },
    { title: 'Enrolled Users', value: '6,450', trend: '+22%', icon: FiUsers },
    { title: 'Session Attendance', value: '92%', trend: '+4%', icon: FiCheckCircle },
    { title: 'Total Revenue', value: '₹4.1 Cr', trend: '+19%', icon: FiTrendingUp },
  ],
  overview: {
    trendValues: [500, 700, 650, 930, 880, 1200],
    top: [
    {
      label: 'Nutrition',
      value: 90,
      display: '1,420'
    },
    {
      label: 'Yoga',
      value: 75,
      display: '1,250'
    },
    {
      label: 'Zumba',
      value: 60,
      display: '980'
    },
    {
      label: 'Mental Wellness',
      value: 45,
      display: '810'
    }
  ],
  },
  defaultImg: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=400',
  programs: [
    {
      id: 1,
      name: 'Yoga',
      price: '₹1,499/mo',
      enrollments: '1,250',
      services: 'Live Classes, Posture Correction, Meditations',
      img: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=400'
    },
    {
      id: 2,
      name: 'Zumba',
      price: '₹1,999/mo',
      enrollments: '980',
      services: 'Group Sessions, Cardio, High Energy Routines',
      img: 'https://images.unsplash.com/photo-1518611012118-696072aa579a?w=400'
    },
    {
      id: 3,
      name: 'Nutrition',
      price: '₹2,499/mo',
      enrollments: '1,420',
      services: 'Personalized Diet Plans, Weekly Consults, Recipes',
      img: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=400'
    },
    {
      id: 4,
      name: 'Mental Wellness',
      price: '₹2,999/mo',
      enrollments: '810',
      services: 'Therapist Consults, Mindfulness, Stress Mgmt',
      img: 'https://images.unsplash.com/photo-1528716321680-815a8cdb8c73?w=400'
    },
    {
      id: 5,
      name: 'Woman Wellness',
      price: '₹1,999/mo',
      enrollments: '650',
      services: 'Hormonal Health, Fitness Routines, Nutrition',
      img: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=400'
    },
    {
      id: 6,
      name: 'Maternity Guidance / Wellness',
      price: '₹3,499/mo',
      enrollments: '440',
      services: 'Prenatal Yoga, Dieting, Lactation Consults',
      img: 'https://images.unsplash.com/photo-1531983412531-1f49a365ffed?w=400'
    },
    {
      id: 7,
      name: 'Senior Wellness',
      price: '₹1,999/mo',
      enrollments: '590',
      services: 'Low Impact Exercises, Joint Care, Diet',
      img: 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=400'
    },
    {
      id: 8,
      name: 'Lifetime Management',
      price: '₹4,999/mo',
      enrollments: '310',
      services: 'Holistic 360 Coaching, Regular Testing, 24/7 Support',
      img: 'https://images.unsplash.com/photo-1499540633125-484965b60031?w=400'
    }
  ],
  reports: [
    {
      program: 'Nutrition',
      active: '1,420',
      completed: '1,100',
      revenue: '₹62.5 L',
      rating: '4.9'
    },
    {
      program: 'Yoga',
      active: '1,250',
      completed: '890',
      revenue: '₹48.2 L',
      rating: '4.8'
    },
    {
      program: 'Zumba',
      active: '980',
      completed: '610',
      revenue: '₹35.4 L',
      rating: '4.7'
    },
    {
      program: 'Mental Wellness',
      active: '810',
      completed: '590',
      revenue: '₹28.1 L',
      rating: '4.9'
    }
  ],
  words: {
    singular: 'Wellness',
    searchPlaceholder: 'Search wellness programs...',
    formTitle: 'Create New Wellness Program',
    formSubtitle: 'Configure details, services, and pricing',
    namePlaceholder: 'e.g., Mindfulness & Meditation',
    servicesPlaceholder: 'e.g., Live Sessions, 1-on-1 Consults, Diet Plan...',
    reportHeader: 'Wellness Program',
    reportsTitle: 'Program Performance Report'
  },
  settings: [
    {
      title: 'Program Management Rules',
      items: [
        {
          title: 'Require Health Assessment',
          desc: 'Mandatory before joining'
        },
        {
          title: 'Flexible Session Scheduling',
          desc: 'Users can pick their batch'
        },
        {
          title: 'Enable Group Classes',
          desc: 'Allow up to 50 users per session'
        },
        {
          title: 'Weekly Wellness Reminders',
          desc: 'Send push notifications to users'
        }
      ]
    }
  ],
};

const WellnessProgramsDetails: FC<ServiceDetailProps> = ({ service }) => <ProgramServiceDetails service={service} config={CONFIG} />;

export default WellnessProgramsDetails;
