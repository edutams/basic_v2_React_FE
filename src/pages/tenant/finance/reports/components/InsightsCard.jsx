import React from 'react';
import { Box, Typography, Skeleton, Chip, useTheme } from '@mui/material';
import ParentCard from '@/components/shared/ParentCard';
import { IconBulb, IconCircleCheck, IconAlertTriangle } from '@tabler/icons';
import { IconSparkles } from '@tabler/icons-react';

const DEFAULT_ITEM_ICON = { icon: IconCircleCheck, color: '#16A34A' };
const ITEM_ICONS = {
  success: DEFAULT_ITEM_ICON,
  warning: { icon: IconAlertTriangle, color: '#D97706' },
};

// Shared "Key Insights" card — reused by every report tab across both
// Income & Expenditure and Balance Sheet (Account Summary, Asset Details,
// Trend & Analysis, etc. all show the same bulleted-checkmark style, just
// different copy). `layout="row"` lays items out as a wrapping horizontal
// strip instead of a vertical list, matching the full-width summary tabs
// (Balance Sheet, Trend & Analysis) rather than the narrower right-rail
// placement the other tabs use.
//
// `items` accepts either a plain string (always a green checkmark, as
// before) or `{ text, tone, action: { label, onClick } }` for a warning
// triangle and/or an inline link — added for Payroll's Grade Assignment
// "Intelligent Insight" panel without changing any existing caller.
const InsightsCard = ({ title = 'Key Insights', items, layout = 'column', loading = false, badge }) => {
  const theme = useTheme();
  return (
    <ParentCard
      title={
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <IconBulb size={18} color="#D97706" />
          <Typography sx={{ fontWeight: 700, fontSize: 15.5 }}>{title}</Typography>
          {badge && (
            <Chip
              icon={<IconSparkles size={12} />}
              label={badge}
              size="small"
              sx={{
                height: 20,
                fontSize: 10.5,
                fontWeight: 700,
                bgcolor: '#F3E8FF',
                color: '#7C3AED',
                '& .MuiChip-icon': { color: '#7C3AED', ml: '6px' },
              }}
            />
          )}
        </Box>
      }
      sx={{
        '& .MuiCardHeader-root': { pb: 0.5, pt: 1.75, px: 2 },
        '& .MuiCardContent-root': { p: 2, '&:last-child': { pb: 2 } },
      }}
    >
      {loading ? (
        <Box sx={{ minHeight: 120, display: 'flex', flexDirection: 'column', gap: 1.25, justifyContent: 'center' }}>
          {[90, 75, 60].map((w, idx) => (
            <Skeleton key={idx} variant="text" width={`${w}%`} height={16} />
          ))}
        </Box>
      ) : items.length === 0 ? (
        // Reserves the same card height an empty InsightsCard would
        // otherwise collapse to (header-only) when it genuinely has
        // nothing to say yet.
        <Box sx={{ minHeight: 120, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>Nothing to show yet.</Typography>
        </Box>
      ) : (
      <Box
        sx={
          layout === 'row'
            ? { display: 'flex', flexWrap: 'wrap', gap: 2.5 }
            : { display: 'flex', flexDirection: 'column', gap: 1 }
        }
      >
        {items.map((item) => {
          const isPlain = typeof item === 'string';
          const text = isPlain ? item : item.text;
          const { icon: ItemIcon, color } = ITEM_ICONS[isPlain ? 'success' : item.tone || 'success'] || DEFAULT_ITEM_ICON;
          return (
            <Box
              key={text}
              sx={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 1,
                ...(layout === 'row' && { flex: '1 1 220px', minWidth: 220 }),
              }}
            >
              <ItemIcon size={15} color={color} style={{ marginTop: 2, flexShrink: 0 }} />
              <Typography sx={{ fontSize: 12.5, color: theme.palette.text.primary }}>
                {text}
                {!isPlain && item.action && (
                  <Box
                    component="span"
                    onClick={item.action.onClick}
                    sx={{
                      ml: 0.75,
                      fontWeight: 700,
                      color: theme.palette.primary.main,
                      cursor: 'pointer',
                      '&:hover': { textDecoration: 'underline' },
                    }}
                  >
                    {item.action.label}
                  </Box>
                )}
              </Typography>
            </Box>
          );
        })}
      </Box>
      )}
    </ParentCard>
  );
};

export default InsightsCard;
