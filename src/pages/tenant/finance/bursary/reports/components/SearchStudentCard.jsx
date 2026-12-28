import React, { useEffect, useRef, useState } from 'react';
import { Avatar, Box, Chip, CircularProgress, Divider, InputAdornment, Link, TextField, Typography, useTheme } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { IconSearch, IconCircleCheck, IconAlertTriangle, IconArrowRight } from '@tabler/icons-react';
import { searchBursaryStudents, fetchBursaryStudentDetail } from '@/api/tenant/bursary/bursaryReportsApi';
import { useNotification } from 'src/hooks/useNotification';
import { encodeLinkParams } from '@/utils/scoreLinks';
import ReportSectionCard from './ReportSectionCard';
import StudentPickerModal from './StudentPickerModal';
import { formatNaira } from '../constants';

// Real search-student logic, per the CEO's spec on the mockup: "if search
// return more than 1 items, make it load in pop up. once a choice is
// selected, return to the page to display. otherwise display as shown."
//   - 2+ matches -> StudentPickerModal; picking one closes it and displays
//     that student inline below, same as a direct single match.
//   - 1 match -> displayed inline directly, no popup.
//   - 0 matches -> inline "no student found" message.
const SearchStudentCard = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const navigate = useNavigate();
  const notify = useNotification();

  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [noMatch, setNoMatch] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerResults, setPickerResults] = useState([]);
  const [result, setResult] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const debounceRef = useRef(null);

  const loadStudentDetail = (userId) => {
    setDetailLoading(true);
    setPickerOpen(false);
    fetchBursaryStudentDetail(userId)
      .then((res) => {
        const { student, summary, invoices } = res.data;
        // invoices are scoped to the same (resolved) term the summary is
        // computed over, so the first row's session/term names are the
        // period these figures actually describe.
        const periodLabel = invoices?.[0]
          ? `${invoices[0].session_name ?? ''} — ${invoices[0].term_name ?? ''}`.trim()
          : null;

        setResult({
          user_id: student.user_id,
          name: student.name,
          admission_no: student.admission_no,
          class_name: student.full_class,
          period_label: periodLabel,
          status: summary.total_outstanding > 0 ? 'Owing' : 'Up to Date',
          total_fees: summary.total_expected,
          total_paid: summary.total_paid,
          outstanding: summary.total_outstanding,
        });
      })
      .catch(() => notify('Failed to load student details', 'error'))
      .finally(() => setDetailLoading(false));
  };

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (query.trim().length < 2) {
      setSearching(false);
      setNoMatch(false);
      return undefined;
    }

    setSearching(true);
    debounceRef.current = setTimeout(() => {
      searchBursaryStudents(query.trim())
        .then((res) => {
          const matches = res.data ?? [];
          if (matches.length > 1) {
            setPickerResults(matches);
            setPickerOpen(true);
            setNoMatch(false);
          } else if (matches.length === 1) {
            setNoMatch(false);
            loadStudentDetail(matches[0].user_id);
          } else {
            setResult(null);
            setNoMatch(true);
          }
        })
        .catch(() => notify('Failed to search students', 'error'))
        .finally(() => setSearching(false));
    }, 350);

    return () => clearTimeout(debounceRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  return (
    <ReportSectionCard icon={IconSearch} title="Search Student">
      <Typography sx={{ fontSize: 12.5, fontWeight: 500, color: 'text.secondary', mb: 1.25 }}>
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
          endAdornment: (searching || detailLoading) && (
            <InputAdornment position="end">
              <CircularProgress size={14} />
            </InputAdornment>
          ),
          sx: { borderRadius: '8px', fontSize: 13.5 },
        }}
      />

      {noMatch && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mt: 1.5 }}>
          <IconAlertTriangle size={14} color="#D97706" />
          <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>No student found.</Typography>
        </Box>
      )}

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
                bgcolor: result.status === 'Up to Date' ? (isDark ? 'rgba(22,163,74,0.18)' : '#DCFCE7') : (isDark ? 'rgba(220,38,38,0.18)' : '#FEE2E2'),
                color: result.status === 'Up to Date' ? '#16A34A' : '#DC2626',
                fontWeight: 700,
                fontSize: 11,
                '& .MuiChip-icon': { color: result.status === 'Up to Date' ? '#16A34A' : '#DC2626' },
              }}
            />
          </Box>

          {result.period_label && (
            <Typography sx={{ mt: 0.75, fontSize: 11, color: 'text.secondary' }}>
              Showing fees for {result.period_label}
            </Typography>
          )}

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
            onClick={() => navigate(`/profile/learner?t=${encodeLinkParams({ id: result.user_id })}`)}
            sx={{ mt: 1.25, fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 0.5 }}
          >
            View Transaction History <IconArrowRight size={14} />
          </Link>
        </>
      )}

      <StudentPickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        results={pickerResults}
        onSelect={(student) => loadStudentDetail(student.user_id)}
      />
    </ReportSectionCard>
  );
};

export default SearchStudentCard;
