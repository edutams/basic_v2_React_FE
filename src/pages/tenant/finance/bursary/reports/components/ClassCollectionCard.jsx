import React, { useEffect, useState } from 'react';
import { Box, Table, TableBody, TableCell, TableHead, TableRow, useTheme } from '@mui/material';
import { IconUsersGroup } from '@tabler/icons-react';
import { fetchBursaryClassCollection } from '@/api/tenant/bursary/bursaryReportsApi';
import { useNotification } from 'src/hooks/useNotification';
import ReportSectionCard from './ReportSectionCard';
import SessionTermFilter from './SessionTermFilter';
import { resolveSessionTermId } from '../constants';

const thCell = { fontWeight: 700, py: 1, px: 1.25, fontSize: 12.5 };
const tdCell = { py: 0.75, px: 1.25, fontSize: 13 };

const efficiencyColor = (pct) => {
  if (pct >= 93) return '#16A34A';
  if (pct >= 88) return '#D97706';
  return '#DC2626';
};

// Owns its own session/term filter + fetch, same pattern as FeesCollectionsCard.
const ClassCollectionCard = ({ sessionTerms, sessionOptions, termOptions, defaultSessionId, defaultTermId }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const notify = useNotification();
  const [sessionId, setSessionId] = useState(defaultSessionId ?? null);
  const [termId, setTermId] = useState(defaultTermId ?? null);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (sessionId == null && defaultSessionId != null) setSessionId(defaultSessionId);
    if (termId == null && defaultTermId != null) setTermId(defaultTermId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultSessionId, defaultTermId]);

  useEffect(() => {
    if (sessionId == null || termId == null) return;
    const sessionTermId = resolveSessionTermId(sessionTerms, sessionId, termId);
    if (!sessionTermId) {
      setRows([]);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    fetchBursaryClassCollection(sessionTermId)
      .then((res) => {
        if (active) setRows(res.data ?? []);
      })
      .catch(() => {
        if (active) notify('Failed to load class collection performance', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [sessionId, termId, sessionTerms, notify]);

  const totalStudents = rows.reduce((sum, r) => sum + r.students, 0);
  const totalProjected = rows.reduce((sum, r) => sum + r.projected, 0);
  const totalCollected = rows.reduce((sum, r) => sum + r.collected, 0);
  const totalEfficiency = totalProjected > 0 ? (totalCollected / totalProjected) * 100 : 0;
  const headerBg = isDark ? 'rgba(255,255,255,0.09)' : '#EDEFF3';

  return (
    <ReportSectionCard
      icon={IconUsersGroup}
      title="Class Collection Performance"
      loading={loading && rows.length === 0}
      headerRight={
        <SessionTermFilter
          sessions={sessionOptions}
          terms={termOptions}
          sessionId={sessionId}
          termId={termId}
          onSessionChange={setSessionId}
          onTermChange={setTermId}
        />
      }
    >
      <Box sx={{ overflowX: 'auto' }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ bgcolor: headerBg, position: 'sticky', top: 0, zIndex: 1 }}>
              <TableCell sx={thCell}>Class</TableCell>
              <TableCell sx={thCell} align="right">No. of Students</TableCell>
              <TableCell sx={thCell} align="right">Projected (₦)</TableCell>
              <TableCell sx={thCell} align="right">Collected (₦)</TableCell>
              <TableCell sx={thCell} align="right">Efficiency</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row) => {
              const efficiency = row.projected > 0 ? (row.collected / row.projected) * 100 : 0;
              return (
                <TableRow key={row.class_name}>
                  <TableCell sx={tdCell}>{row.class_name}</TableCell>
                  <TableCell sx={tdCell} align="right">{row.students.toLocaleString('en-NG')}</TableCell>
                  <TableCell sx={tdCell} align="right">{row.projected.toLocaleString('en-NG')}</TableCell>
                  <TableCell sx={tdCell} align="right">{row.collected.toLocaleString('en-NG')}</TableCell>
                  <TableCell sx={{ ...tdCell, fontWeight: 700, color: efficiencyColor(efficiency) }} align="right">
                    {efficiency.toFixed(1)}%
                  </TableCell>
                </TableRow>
              );
            })}
            <TableRow sx={{ bgcolor: theme.palette.mode === 'dark' ? 'rgba(124,58,237,0.12)' : '#F3E8FF' }}>
              <TableCell sx={{ ...tdCell, fontWeight: 800 }}>Total</TableCell>
              <TableCell sx={{ ...tdCell, fontWeight: 800 }} align="right">{totalStudents.toLocaleString('en-NG')}</TableCell>
              <TableCell sx={{ ...tdCell, fontWeight: 800 }} align="right">{totalProjected.toLocaleString('en-NG')}</TableCell>
              <TableCell sx={{ ...tdCell, fontWeight: 800 }} align="right">{totalCollected.toLocaleString('en-NG')}</TableCell>
              <TableCell sx={{ ...tdCell, fontWeight: 800, color: efficiencyColor(totalEfficiency) }} align="right">
                {totalEfficiency.toFixed(1)}%
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </Box>
    </ReportSectionCard>
  );
};

export default ClassCollectionCard;
