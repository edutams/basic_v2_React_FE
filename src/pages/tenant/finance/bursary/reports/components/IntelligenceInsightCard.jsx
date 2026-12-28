import React from 'react';
import { Box, Chip, Typography, useTheme } from '@mui/material';
import { IconSparkles, IconCircleCheck, IconAlertTriangle, IconBulb } from '@tabler/icons-react';
import ReportSectionCard from './ReportSectionCard';

const ToneIcon = ({ tone }) =>
  tone === 'warning' ? (
    <IconAlertTriangle size={15} color="#D97706" style={{ marginTop: 2, flexShrink: 0 }} />
  ) : (
    <IconCircleCheck size={15} color="#16A34A" style={{ marginTop: 2, flexShrink: 0 }} />
  );

const IntelligenceInsightCard = ({ insights, recommendation, loading }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  return (
    <ReportSectionCard
      icon={IconSparkles}
      title="Intelligence Insight"
      loading={loading}
      skeletonHeight={180}
      headerRight={
        <Chip
          icon={<IconSparkles size={13} />}
          label="AI"
          size="small"
          sx={{
            bgcolor: isDark ? 'rgba(124,58,237,0.2)' : '#F3E8FF',
            color: '#7C3AED',
            fontWeight: 700,
            fontSize: 11,
            '& .MuiChip-icon': { color: '#7C3AED' },
          }}
        />
      }
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        {(insights ?? []).map((item, idx) => (
          <Box key={idx} sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
            <ToneIcon tone={item.tone} />
            <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>{item.text}</Typography>
          </Box>
        ))}
      </Box>

      {recommendation && (
        <Box
          sx={{
            mt: 1.5,
            p: 1.25,
            borderRadius: '10px',
            bgcolor: isDark ? 'rgba(124,58,237,0.12)' : '#F5F3FF',
            border: '1px solid',
            borderColor: isDark ? 'rgba(124,58,237,0.3)' : '#DDD6FE',
            display: 'flex',
            alignItems: 'flex-start',
            gap: 1,
          }}
        >
          <IconBulb size={16} color="#7C3AED" style={{ flexShrink: 0, marginTop: 1 }} />
          <Typography sx={{ fontSize: 12.5 }}>
            <Box component="span" sx={{ fontWeight: 700, color: '#7C3AED' }}>
              Recommendation:{' '}
            </Box>
            {recommendation}
          </Typography>
        </Box>
      )}
    </ReportSectionCard>
  );
};

export default IntelligenceInsightCard;
