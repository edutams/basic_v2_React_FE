import React from 'react';
import { Box, Chip, Table, TableBody, TableCell, TableHead, TableRow, useTheme } from '@mui/material';
import { IconFileReport } from '@tabler/icons-react';
import ReportSectionCard from './ReportSectionCard';

const thCell = { fontWeight: 700, py: 1, px: 1.25, fontSize: 12.5 };
const tdCell = { py: 0.75, px: 1.25, fontSize: 12.5 };

const efficiencyColor = (pct) => {
  if (pct >= 93) return '#16A34A';
  if (pct >= 88) return '#D97706';
  return '#DC2626';
};

const TermRevenueSummaryCard = ({ rows, loading }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  return (
    <ReportSectionCard icon={IconFileReport} title="Term Revenue Summary" loading={loading} skeletonHeight={220}>
      <Box sx={{ overflowX: 'auto' }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ bgcolor: isDark ? 'rgba(255,255,255,0.09)' : '#EDEFF3', position: 'sticky', top: 0, zIndex: 1 }}>
              <TableCell sx={thCell}>Term</TableCell>
              <TableCell sx={thCell} align="right">Projected (₦)</TableCell>
              <TableCell sx={thCell} align="right">Collected (₦)</TableCell>
              <TableCell sx={thCell} align="right">Efficiency</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {(rows ?? []).map((row) => {
              const efficiency = row.projected > 0 ? (row.collected / row.projected) * 100 : 0;
              return (
                <TableRow
                  key={row.term}
                  sx={row.current ? { bgcolor: isDark ? 'rgba(124,58,237,0.12)' : '#F5F3FF' } : undefined}
                >
                  <TableCell sx={tdCell}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                      {row.term}
                      {row.current && (
                        <Chip
                          label="Current"
                          size="small"
                          sx={{ height: 18, fontSize: 10, fontWeight: 700, bgcolor: '#7C3AED', color: '#fff' }}
                        />
                      )}
                    </Box>
                  </TableCell>
                  <TableCell sx={tdCell} align="right">{row.projected.toLocaleString('en-NG')}</TableCell>
                  <TableCell sx={tdCell} align="right">{row.collected.toLocaleString('en-NG')}</TableCell>
                  <TableCell sx={{ ...tdCell, fontWeight: 700, color: efficiencyColor(efficiency) }} align="right">
                    {efficiency.toFixed(1)}%
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Box>
    </ReportSectionCard>
  );
};

export default TermRevenueSummaryCard;
