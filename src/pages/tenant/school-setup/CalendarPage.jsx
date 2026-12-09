import { useState, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { Box, Tab, Tabs } from '@mui/material';
import Breadcrumb from '@/layouts/landlord/shared/breadcrumb/Breadcrumb';
import ParentCard from '@/components/shared/ParentCard';
import SetCalendarTab from './components/SetCalendarTab';
import HolidaySection from './components/HolidaySection';
import WeeklyActivityRoster from './components/WeeklyActivityRoster';

import ShowTourGuideButton from '@/components/shared/ShowTourGuideButton';

const BCrumb = [{ to: '/', title: 'Home' }, { title: 'Calendar' }];

const CalendarPage = () => {
  // Deep-linked here (e.g. from the dashboard's "Nothing posted for this
  // week yet" prompt) with a target tab + the week to land on and highlight
  // in the Weekly Activity & Roster table — see AnnouncementsCard.
  const location = useLocation();
  const [activeTab, setActiveTab] = useState(location.state?.tab ?? 0);
  const [refreshKey, setRefreshKey] = useState(0);
  // HolidaySection owns its own tour (inside its own AclTourProvider) — this
  // ref is how the shared button below actually reaches it, since the
  // button itself lives outside that provider. It no longer auto-plays on
  // tab switch; this button is the only way to (re)start it.
  const holidayTourRef = useRef(null);

  const handleCalendarUpdate = () => {
    setRefreshKey((prev) => prev + 1);
  };

  return (
    <Box>
      <Breadcrumb title="Calendar" items={BCrumb} />

      <ParentCard
        sx={{
          '& .MuiCardHeader-root': { pb: 0.5, pt: 1.5, px: 1.75 },
          '& .MuiCardContent-root': { p: 1.75, '&:last-child': { pb: 1.5 } },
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
              <Tab label="Calendar Setup" />
              <Tab label="Holiday Setup" />
              <Tab label="Weekly Activity & Roster" />
            </Tabs>
            {/* Only Holiday Setup has a guided tour right now — showing this on
                other tabs would just be a dead button. */}
            {activeTab === 1 && (
              <ShowTourGuideButton
                data-tour="calendar-tour"
                onClick={() => holidayTourRef.current?.startTour()}
              />
            )}
          </Box>
        }
      >
        {activeTab === 0 && <SetCalendarTab onUpdate={handleCalendarUpdate} />}
        {activeTab === 1 && <HolidaySection ref={holidayTourRef} refreshKey={refreshKey} />}
        {activeTab === 2 && (
          <WeeklyActivityRoster highlightWeekTermId={location.state?.highlightWeekTermId} />
        )}
      </ParentCard>
    </Box>
  );
};

export default CalendarPage;
