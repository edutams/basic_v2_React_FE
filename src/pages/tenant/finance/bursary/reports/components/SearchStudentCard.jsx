import React, { useState } from 'react';
import { Avatar, Box, Chip, Divider, InputAdornment, Link, TextField, Typography, useTheme } from '@mui/material';
import { IconSearch, IconCircleCheck, IconArrowRight } from '@tabler/icons-react';
import ReportSectionCard from './ReportSectionCard';
import { formatNaira } from '../constants';

// Dummy-data only for now — typing never actually filters anything until
// this is wired to a real per-student lookup endpoint (see index.jsx's
// header comment). The sample result below always renders, purely so the
// layout/spacing of a found result can be reviewed.
const SearchStudentCard = ({ result }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [query, setQuery] = useState('');

  return (
    <ReportSectionCard icon={IconSearch} title="Search Student">
      <Typography sx={{ fontSize: 12, color: 'text.secondary', mb: 1.25, mt: -1 }}>
        View payment status and transaction history
      </Typography>
      <TextField
        fullWidth
        size="small"
        placeholder="Search by name, admission no, or class..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <IconSearch size={16} />
            </InputAdornment>
          ),
          sx: { borderRadius: '8px', fontSize: 13.5 },
        }}
      />

      {result && (
        <>
          <Divider sx={{ my: 1.5 }} />
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
            <Avatar sx={{ width: 40, height: 40, bgcolor: '#F3E8FF', color: '#9333EA', fontWeight: 700 }}>
              {result.name.charAt(0)}
            </Avatar>
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography sx={{ fontSize: 13.5, fontWeight: 700 }} noWrap>
                {result.name}
              </Typography>
              <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }} noWrap>
                {result.admission_no} | {result.class_name}
              </Typography>
            </Box>
            <Chip
              icon={<IconCircleCheck size={13} />}
              label={result.status}
              size="small"
              sx={{
                bgcolor: isDark ? 'rgba(22,163,74,0.18)' : '#DCFCE7',
                color: '#16A34A',
                fontWeight: 700,
                fontSize: 11,
                '& .MuiChip-icon': { color: '#16A34A' },
              }}
            />
          </Box>

          <Box
            sx={{
              mt: 1.5,
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 1,
              p: 1.25,
              borderRadius: '10px',
              bgcolor: isDark ? 'rgba(255,255,255,0.04)' : '#F8FAFC',
            }}
          >
            <Box>
              <Typography sx={{ fontSize: 10.5, color: 'text.secondary', fontWeight: 600 }}>Total Fees</Typography>
              <Typography sx={{ fontSize: 13, fontWeight: 700 }}>{formatNaira(result.total_fees)}</Typography>
            </Box>
            <Box>
              <Typography sx={{ fontSize: 10.5, color: 'text.secondary', fontWeight: 600 }}>Total Paid</Typography>
              <Typography sx={{ fontSize: 13, fontWeight: 700 }}>{formatNaira(result.total_paid)}</Typography>
            </Box>
            <Box>
              <Typography sx={{ fontSize: 10.5, color: 'text.secondary', fontWeight: 600 }}>Outstanding</Typography>
              <Typography sx={{ fontSize: 13, fontWeight: 700, color: result.outstanding > 0 ? '#DC2626' : '#16A34A' }}>
                {formatNaira(result.outstanding)}
              </Typography>
            </Box>
          </Box>

          <Link
            component="button"
            underline="hover"
            sx={{ mt: 1.25, fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 0.5 }}
          >
            View Transaction History <IconArrowRight size={14} />
          </Link>
        </>
      )}
    </ReportSectionCard>
  );
};

export default SearchStudentCard;
