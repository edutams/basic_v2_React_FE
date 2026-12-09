import React from 'react';
import PageContainer from '@/components/container/PageContainer';
import Breadcrumb from '@/layouts/landlord/shared/breadcrumb/Breadcrumb';
import { CardContent } from '@mui/material';
import BlankCard from '@/components/shared/BlankCard';
import DivisionList from './components/DivisionList';

const BCrumb = [
  {
    to: '/',
    title: 'Home',
  },
  {
    title: 'School Divisions',
  },
];

const SchoolDivisionsManager = () => (
  <PageContainer title="School Divisions" description="Manage academic divisions schools can select from">
    <Breadcrumb title="School Divisions" items={BCrumb} />
    <BlankCard>
      <CardContent>
        <DivisionList />
      </CardContent>
    </BlankCard>
  </PageContainer>
);

export default SchoolDivisionsManager;
