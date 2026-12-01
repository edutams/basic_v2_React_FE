import React from 'react';
import { Box, Typography, useTheme } from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { IconCalendarStats } from '@tabler/icons';
import dayjs from 'dayjs';
import SessionTermFilter from '@/components/shared/filters/SessionTermFilter';

const dateFieldSx = {
  borderRadius: '8px',
  fontSize: 13.5,
  fontWeight: 600,
  minWidth: 150,
};

/**
 * The "actual cards" filter — fully independent of the page's own top
 * Period/Compare dropdowns (those stay dedicated to the stats row's
 * growth-vs-compare numbers only; see FinanceReportController's
 * resolveCardsPeriod()/resolveDateRange()/resolveAsAtDate() docblocks).
 *
 * Session and Term are two separate selects (not a combined period
 * dropdown), reusing `SessionTermFilter` — the same component Post Income
 * uses — which auto-preselects the currently active session/term.
 *
 * `mode="range"` (Income & Expenditure: a flow over a period) additionally
 * lets the user narrow the selected term down to a From/To calendar-date
 * range. `mode="asAt"` (Balance Sheet: a point-in-time snapshot) instead
 * lets them pick a single calendar date, snapshotting "as at" that date.
 */
const CardsPeriodFilter = ({ mode, value, onChange }) => {
  const theme = useTheme();

  // A different session/term invalidates any explicit date range picked
  // against the old one, same as before when switching the combined period.
  const handleSessionTermChange = ({ sessionId, termId }) => {
    if (mode === 'range') onChange({ ...value, sessionId, termId, from: '', to: '' });
    else onChange({ ...value, sessionId, termId, asAt: '' });
  };

  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.25 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
        <IconCalendarStats size={15} color={theme.palette.text.secondary} />
        <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: 'text.secondary', whiteSpace: 'nowrap' }}>
          Cards:
        </Typography>
      </Box>

      <SessionTermFilter onChange={handleSessionTermChange} size="small" minWidth={150} />

      <LocalizationProvider dateAdapter={AdapterDayjs}>
        {mode === 'range' ? (
          <>
            <DatePicker
              label="From"
              value={value.from ? dayjs(value.from) : null}
              onChange={(newValue) => onChange({ ...value, from: newValue?.isValid() ? newValue.format('YYYY-MM-DD') : '' })}
              maxDate={value.to ? dayjs(value.to) : undefined}
              format="DD MMM YYYY"
              slotProps={{
                textField: { size: 'small', sx: dateFieldSx },
                field: { clearable: true },
              }}
            />
            <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>to</Typography>
            <DatePicker
              label="To"
              value={value.to ? dayjs(value.to) : null}
              onChange={(newValue) => onChange({ ...value, to: newValue?.isValid() ? newValue.format('YYYY-MM-DD') : '' })}
              minDate={value.from ? dayjs(value.from) : undefined}
              format="DD MMM YYYY"
              slotProps={{
                textField: { size: 'small', sx: dateFieldSx },
                field: { clearable: true },
              }}
            />
          </>
        ) : (
          <DatePicker
            label="As at"
            value={value.asAt ? dayjs(value.asAt) : null}
            onChange={(newValue) => onChange({ ...value, asAt: newValue?.isValid() ? newValue.format('YYYY-MM-DD') : '' })}
            maxDate={dayjs()}
            format="DD MMM YYYY"
            slotProps={{
              textField: { size: 'small', sx: { ...dateFieldSx, minWidth: 170 } },
              field: { clearable: true },
            }}
          />
        )}
      </LocalizationProvider>
    </Box>
  );
};

export default CardsPeriodFilter;
