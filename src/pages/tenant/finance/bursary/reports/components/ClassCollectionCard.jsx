import React, { useState } from 'react';
import { Box, Table, TableBody, TableCell, TableHead, TableRow, useTheme } from '@mui/material';
import { IconUsersGroup } from '@tabler/icons-react';
import ReportSectionCard from './ReportSectionCard';
import SessionTermFilter from './SessionTermFilter';
import { DUMMY_SESSIONS, DUMMY_TERM_OPTIONS } from '../constants';

const thCell = { fontWeight: 700, py: 1, px: 1.25, fontSize: 12.5 };
const tdCell = { py: 0.75, px: 1.25, fontSize: 13 };

const efficiencyColor = (pct) => {
  if (pct >= 93) return '#16A34A';
  if (pct >= 88) return '#D97706';
  return '#DC2626';
};

const ClassCollectionCard = ({ rows }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [sessionId, setSessionId] = useState(DUMMY_SESSIONS[0].id);
  const [termId, setTermId] = useState(DUMMY_TERM_OPTIONS[1].id);
  const totalStudents = rows.reduce((sum, r) => sum + r.students, 0);
  const totalProjected = rows.reduce((sum, r) => sum + r.projected, 0);
  const totalCollected = rows.reduce((sum, r) => sum + r.collected, 0);
  const totalEfficiency = totalProjected > 0 ? (totalCollected / totalProjected) * 100 : 0;
  const headerBg = isDark ? 'rgba(255,255,255,0.06)' : '#F9FAFB';

  return (
    <ReportSectionCard
      icon={IconUsersGroup}
      title="Class Collection Performance"
      headerRight={
        <SessionTermFilter sessionId={sessionId} termId={termId} onSessionChange={setSessionId} onTermChange={setTermId} />
      }
    >
      <Box sx={{ overflowX: 'auto' }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ bgcolor: headerBg }}>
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
