import React, { useState } from 'react';
import { Box, Typography, Tabs, Tab, useTheme } from '@mui/material';
import { IconStack2 } from '@tabler/icons';
import PageContainer from '@/components/container/PageContainer';
import ParentCard from '@/components/shared/ParentCard';
import GradeStructureTab from './GradeStructureTab';
import GradeAssignmentTab from './GradeAssignmentTab';

const SalaryStructure = () => {
  const theme = useTheme();
  const [activeTab, setActiveTab] = useState(0);

  return (
    <PageContainer
      title="Salary Structure (Grade Level)"
      description="Define grade levels and set salary components for each grade"
    >
      <Box sx={{ mt: 1 }}>
        <Box sx={{ display: 'flex', gap: 1.5, mb: 2.5 }}>
          <Box
            sx={{
              width: 44,
              height: 44,
              borderRadius: '12px',
              bgcolor: theme.palette.primary.main,
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <IconStack2 size={24} />
          </Box>
          <Box>
            <Typography sx={{ fontSize: { xs: 18, md: 22 }, fontWeight: 700 }}>
              Salary Structure (Grade Level)
            </Typography>
            <Typography sx={{ fontSize: 13.5, color: 'text.secondary' }}>
              Define grade levels and set salary components for each grade. Assign grade to staff to
              generate salary automatically.
            </Typography>
          </Box>
        </Box>

        <ParentCard
          sx={{
            '& .MuiCardHeader-root': { pb: 0.5, pt: 1.5, px: 1.75 },
            '& .MuiCardContent-root': { p: 1.75, pt: 1.5, '&:last-child': { pb: 1.5 } },
          }}
          title={
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderBottom: 1,
                borderColor: 'divider',
                width: '100%',
              }}
            >
              <Tabs
                value={activeTab}
                onChange={(_, v) => setActiveTab(v)}
                variant="scrollable"
                scrollButtons="auto"
                sx={{
                  '& .MuiTab-root': {
                    textTransform: 'none',
                    fontWeight: 600,
                    fontSize: '15px',
                    py: 1.5,
                  },
                }}
              >
                <Tab label="Grade Structure" />
                <Tab label="Grade Assignment" />
              </Tabs>
            </Box>
          }
        >
          {activeTab === 0 ? (
            <GradeStructureTab />
          ) : (
            <GradeAssignmentTab onNavigateToGradeStructure={() => setActiveTab(0)} />
          )}
        </ParentCard>
      </Box>
    </PageContainer>
  );
};

export default SalaryStructure;
