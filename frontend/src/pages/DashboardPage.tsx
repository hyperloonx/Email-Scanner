import React from 'react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { DashboardOverview } from '../components/dashboard/DashboardOverview';

export const DashboardPage: React.FC = () => (
  <DashboardLayout>
    <DashboardOverview />
  </DashboardLayout>
);
