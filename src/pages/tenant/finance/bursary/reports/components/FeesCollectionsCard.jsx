import React, { useState } from 'react';
import { Box, Table, TableBody, TableCell, TableHead, TableRow, Typography, useTheme } from '@mui/material';
import { IconListCheck } from '@tabler/icons-react';
import ReportSectionCard from './ReportSectionCard';
import SessionTermFilter from './SessionTermFilter';
import { DUMMY_SESSIONS, DUMMY_TERM_OPTIONS, formatNaira } from '../constants';

const thCell = { fontWeight: 700, py: 1, px: 1.25, fontSize: 12.5 };
const tdCell = { py: 0.75, px: 1.25, fontSize: 13 };

const efficiencyColor = (pct) => {
  if (pct >= 93) return '#16A34A';
  if (pct >= 88) return '#D97706';
  return '#DC2626';
};

const FeesCollectionsCard = ({ rows }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [sessionId, setSessionId] = useState(DUMMY_SESSIONS[0].id);
  const [termId, setTermId] = useState(DUMMY_TERM_OPTIONS[1].id);
  const totalProjected = rows.reduce((sum, r) => sum + r.projected, 0);
  const totalCollected = rows.reduce((sum, r) => sum + r.collected, 0);
  const totalEfficiency = totalProjected > 0 ? (totalCollected / totalProjected) * 100 : 0;
  const headerBg = isDark ? 'rgba(255,255,255,0.06)' : '#F9FAFB';

  return (
    <ReportSectionCard
      icon={IconListCheck}
      title="Fees Collections"
      headerRight={
        <SessionTermFilter sessionId={sessionId} termId={termId} onSessionChange={setSessionId} onTermChange={setTermId} />
      }
    >
      <Box sx={{ overflowX: 'auto' }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ bgcolor: headerBg }}>
              <TableCell sx={thCell}>Fee Category</TableCell>
              <TableCell sx={thCell} align="right">Projected (₦)</TableCell>
              <TableCell sx={thCell} align="right">Collected (₦)</TableCell>
              <TableCell sx={thCell} align="right">Efficiency</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row) => {
              const efficiency = row.projected > 0 ? (row.collected / row.projected) * 100 : 0;
              return (
                <TableRow key={row.category}>
                  <TableCell sx={tdCell}>{row.category}</TableCell>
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
              <TableCell sx={{ ...tdCell, fontWeight: 800 }} align="right">{totalProjected.toLocaleString('en-NG')}</TableCell>
              <TableCell sx={{ ...tdCell, fontWeight: 800 }} align="right">{totalCollected.toLocaleString('en-NG')}</TableCell>
              <TableCell sx={{ ...tdCell, fontWeight: 800, color: efficiencyColor(totalEfficiency) }} align="right">
                {totalEfficiency.toFixed(1)}%
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </Box>
      <Typography sx={{ mt: 1, fontSize: 11, color: 'text.secondary' }}>
        Total: {formatNaira(totalProjected)} projected · {formatNaira(totalCollected)} collected
      </Typography>
    </ReportSectionCard>
  );
};

export default FeesCollectionsCard;
