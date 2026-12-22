import React, { useContext } from 'react';
import { Box, Paper, Typography, Skeleton, Tooltip, LinearProgress } from '@mui/material';
import { ChevronRight as ChevronRightIcon } from '@mui/icons-material';
import { useTheme } from '@mui/material/styles';
import { CustomizerContext } from 'src/context/CustomizerContext';
import PropTypes from 'prop-types';

const schemeMap = [
  { bg: '#DBEAFE', color: '#2563EB' },
  { bg: '#DCFCE7', color: '#16A34A' },
  { bg: '#F3E8FF', color: '#9333EA' },
  { bg: '#FEF3C7', color: '#D97706' },
  { bg: '#FEE2E2', color: '#DC2626' },
];

/** Shared colors for StatSubtitleParts counts, reused across every
 * split-subtitle (Active/Inactive, Compulsory/Optional, Parent/School, …)
 * so the same category always reads the same color everywhere. */
export const STAT_SUBTITLE_COLORS = {
  success: '#15803D',
  muted: '#6B7280',
  blue: '#1D4ED8',
  amber: '#92400E',
};

/** Renders a StatCard subtitle as "{count} {label} · {count} {label}"
 * with each count bold and colored distinctly from its label, instead of
 * one flat muted string — makes the breakdown readable at a glance instead
 * of all running together in the same muted gray. */
export const StatSubtitleParts = ({ parts }) => (
  <>
    {parts.map((part, idx) => (
      <Box component="span" key={part.label} sx={{ display: 'inline' }}>
        {idx > 0 && (
          <Box component="span" sx={{ color: 'text.disabled', mx: '6px' }}>
            ·
          </Box>
        )}
        <Box component="span" sx={{ fontWeight: 700, color: part.color }}>
          {part.count}
        </Box>
        <Box component="span" sx={{ ml: '4px' }}>
          {part.label}
        </Box>
      </Box>
    ))}
  </>
);

StatSubtitleParts.propTypes = {
  parts: PropTypes.arrayOf(
    PropTypes.shape({
      count: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
      label: PropTypes.string.isRequired,
      color: PropTypes.string,
    }),
  ).isRequired,
};

// Mirrors cardContent's exact structure (icon row + content column + the
// reserved progress row) instead of a generic fixed shape — a skeleton
// shaped differently from what replaces it causes the whole stats row to
// jump/leave blank space the instant real data arrives.
const StatCardSkeleton = ({
  isDark,
  theme,
  hideIcon = false,
  align = 'right',
  subtitle,
  reserveProgressRow = true,
  countFontSize,
  iconSize = 40,
}) => {
  const isLeft = align === 'left';
  return (
    <Paper
      elevation={0}
      sx={{
        borderRadius: '14px',
        p: '14px',
        width: '100%',
        height: '100%',
        boxSizing: 'border-box',
        bgcolor: isDark ? theme.palette.background.paper : '#ffffff',
        border: '1px solid',
        borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#94a3b8',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: isLeft ? 'flex-start' : 'space-between',
          gap: isLeft ? 1.25 : 0,
        }}
      >
        {!hideIcon && (
          <Skeleton
            variant="rounded"
            sx={{ borderRadius: '12px', flexShrink: 0, width: iconSize, height: iconSize }}
          />
        )}
        <Box
          sx={{
            flexGrow: isLeft ? 0 : 1,
            minWidth: 0,
            pl: isLeft ? 0 : 1,
            textAlign: isLeft ? 'left' : 'right',
          }}
        >
          <Skeleton
            variant="text"
            width={isLeft ? '70%' : '50%'}
            height={countFontSize ?? (isLeft ? 24 : 22)}
            sx={{ ml: isLeft ? 0 : 'auto' }}
          />
          <Skeleton
            variant="text"
            width="60%"
            height={16}
            sx={{ mt: 0.5, ml: isLeft ? 0 : 'auto' }}
          />
          {subtitle && (
            <Skeleton
              variant="text"
              width="40%"
              height={14}
              sx={{ mt: 0.25, ml: isLeft ? 0 : 'auto' }}
            />
          )}
        </Box>
      </Box>
      {reserveProgressRow && <Box sx={{ minHeight: 20 }} />}
    </Paper>
  );
};

const StatCard = ({
  count,
  label,
  icon: Icon,
  color,
  colorIndex = 0,
  iconBg,
  iconColor,
  valueColor,
  loading,
  subtitle,
  onClick,
  tooltip,
  tooltipPlacement = 'top',
  progress,
  align = 'right',
  countFontSize,
  iconSize = 40,
  showChevron = false,
  accent = false,
  subtitleAfterValue = false,
  hideIcon = false,
  reserveProgressRow = true,
  sx,
}) => {
  const { isCardShadow } = useContext(CustomizerContext);
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const scheme = {
    bg: iconBg ?? schemeMap[colorIndex % schemeMap.length].bg,
    color: iconColor ?? schemeMap[colorIndex % schemeMap.length].color,
  };
  const isLeft = align === 'left';

  if (loading) {
    return (
      <StatCardSkeleton
        isDark={isDark}
        theme={theme}
        hideIcon={hideIcon}
        align={align}
        subtitle={subtitle}
        reserveProgressRow={reserveProgressRow}
        countFontSize={countFontSize}
        iconSize={iconSize}
      />
    );
  }

  const cardContent = (
    <Paper
      elevation={0}
      onClick={onClick}
      sx={{
        borderRadius: '14px',
        p: '14px',
        pr: showChevron ? '26px' : '14px',
        width: '100%',
        height: '100%',
        boxSizing: 'border-box',
        bgcolor: isDark ? theme.palette.background.paper : '#ffffff',
        ...(accent && {
          backgroundImage: isDark
            ? `linear-gradient(135deg, ${scheme.color}26 0%, transparent 65%)`
            : `linear-gradient(135deg, ${scheme.bg} 0%, #ffffff 75%)`,
          borderTop: '3px solid',
          borderTopColor: scheme.color,
        }),
        border: '1px solid',
        borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#94a3b8',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        position: 'relative',
        overflow: 'hidden',
        transition: 'transform 150ms ease, box-shadow 150ms ease, border-color 150ms ease',
        cursor: onClick ? 'pointer' : 'default',
        '&:hover': {
          transform: 'translateY(-2px)',
          borderColor: accent ? scheme.color : '#94a3b8',
          boxShadow: accent ? `0 6px 16px ${scheme.color}26` : '0 4px 12px rgba(15, 23, 42, 0.08)',
        },
        ...sx,
      }}
    >
      {/* Oversized faded icon watermark — only on the accent variant, so
          existing StatCard usages everywhere else are unaffected. */}
      {accent && Icon && (
        <Icon
          size={72}
          style={{
            position: 'absolute',
            right: -12,
            bottom: -14,
            color: scheme.color,
            opacity: isDark ? 0.14 : 0.1,
            transform: 'rotate(-8deg)',
            zIndex: 0,
          }}
        />
      )}

      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: isLeft ? 'flex-start' : 'space-between',
          gap: isLeft ? 1.25 : 0,
        }}
      >
        {/* Icon Badge — omitted entirely (not just the glyph) when hideIcon
            is set, so the label/value reclaim that space instead of a
            badge-shaped colored square being left behind. */}
        {!hideIcon &&
          (loading ? (
            <Skeleton
              variant="rounded"
              width={40}
              height={40}
              sx={{ borderRadius: '12px', flexShrink: 0 }}
            />
          ) : (
            <Box
              sx={{
                width: iconSize,
                height: iconSize,
                borderRadius: '12px',
                bgcolor: isDark ? 'rgba(255,255,255,0.08)' : scheme.bg,
                color: isDark ? '#ffffff' : scheme.color,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                position: 'relative',
                zIndex: 1,
                boxShadow: accent ? `0 4px 10px ${scheme.color}40` : 'none',
              }}
            >
              {/* iconSize can be a responsive {xs, md, ...} object for the
                  badge box itself (sx resolves that); the glyph's own size
                  prop can't respond the same way, so it's scaled off the
                  smallest breakpoint given — right for mobile, a touch
                  small on a larger fixed badge, which is the safer side. */}
              {Icon && <Icon size={Math.round((typeof iconSize === 'object' ? iconSize.xs ?? 40 : iconSize) * 0.55)} />}
            </Box>
          ))}

        {/* Content */}
        <Box
          sx={{
            flexGrow: isLeft ? 0 : 1,
            minWidth: 0,
            pl: isLeft ? 0 : 1,
            textAlign: isLeft ? 'left' : 'right',
            position: 'relative',
            zIndex: 1,
          }}
        >
          {isLeft && (
            <Typography
              sx={{
                fontSize: 13,
                fontWeight: 600,
                color: isDark ? '#ffffff' : '#4B5563',
              }}
            >
              {label}
            </Typography>
          )}

          {isLeft && subtitle && !subtitleAfterValue && (
            <Typography
              sx={{
                mt: 0.25,
                fontSize: 11,
                fontWeight: 500,
                color: isDark ? 'rgba(255,255,255,0.7)' : '#6B7280',
              }}
            >
              {subtitle}
            </Typography>
          )}

          <Typography
            sx={{
              fontSize: countFontSize ?? (isLeft ? 24 : 22),
              fontWeight: 800,
              lineHeight: 1.15,
              letterSpacing: '-0.02em',
              mt: isLeft ? 0.5 : 0,
              color: isDark ? '#fff' : (valueColor ?? scheme.color),
              wordBreak: 'break-word',
            }}
          >
            {count}
          </Typography>

          {isLeft && subtitle && subtitleAfterValue && (
            <Typography
              sx={{
                mt: 0.5,
                fontSize: 11,
                fontWeight: 500,
                color: isDark ? 'rgba(255,255,255,0.7)' : '#6B7280',
              }}
            >
              {subtitle}
            </Typography>
          )}

          {!isLeft && (
            <Typography
              sx={{
                mt: 0.5,
                fontSize: 13,
                fontWeight: 600,
                color: isDark ? '#ffffff' : '#4B5563',
              }}
            >
              {label}
            </Typography>
          )}

          {!isLeft && subtitle && (
            <Typography
              sx={{
                mt: 0.25,
                fontSize: 11,
                fontWeight: 500,
                color: isDark ? 'rgba(255,255,255,0.7)' : '#6B7280',
              }}
            >
              {subtitle}
            </Typography>
          )}
        </Box>
      </Box>

      {showChevron && (
        <ChevronRightIcon
          fontSize="small"
          sx={{
            position: 'absolute',
            right: 10,
            top: '50%',
            transform: 'translateY(-50%)',
            color: isDark ? 'rgba(255,255,255,0.4)' : 'text.disabled',
            zIndex: 1,
          }}
        />
      )}

      {/* Rendered (even with no `progress`) only when `reserveProgressRow`
          is set — reserves the same bottom-row height as a sibling card
          that does have a progress bar, so a row mixing both kinds of
          StatCard (see AdmissionProcessing.jsx's "Total Applications" next
          to its progress-bar siblings) still lines up instead of this
          card's Paper coming out shorter. Pages where no card in the row
          ever uses `progress` should pass `reserveProgressRow={false}` to
          avoid the dead trailing space that height reservation leaves
          behind. */}
      {reserveProgressRow && (
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          position: 'relative',
          zIndex: 1,
          minHeight: 20,
        }}
      >
        {progress !== undefined && (
          <>
            <LinearProgress
              variant="determinate"
              value={Math.min(100, Math.max(0, progress))}
              sx={{
                flex: 1,
                height: 6,
                borderRadius: 3,
                bgcolor: isDark ? 'rgba(255,255,255,0.12)' : '#E5E7EB',
                '& .MuiLinearProgress-bar': {
                  borderRadius: 3,
                  bgcolor: isDark ? '#fff' : scheme.color,
                },
              }}
            />
            <Typography
              sx={{
                fontSize: 11,
                fontWeight: 700,
                color: isDark ? '#ffffff' : scheme.color,
                flexShrink: 0,
              }}
            >
              {Math.round(progress)}%
            </Typography>
          </>
        )}
      </Box>
      )}
    </Paper>
  );

  if (tooltip) {
    return (
      <Tooltip title={tooltip} placement={tooltipPlacement} arrow>
        <Box sx={{ width: '100%', height: '100%', display: 'flex' }}>{cardContent}</Box>
      </Tooltip>
    );
  }

  return cardContent;
};

StatCard.propTypes = {
  count: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  label: PropTypes.string.isRequired,
  subtitle: PropTypes.node,
  icon: PropTypes.elementType.isRequired,
  color: PropTypes.string,
  colorIndex: PropTypes.number,
  iconBg: PropTypes.string,
  iconColor: PropTypes.string,
  valueColor: PropTypes.string,
  loading: PropTypes.bool,
  onClick: PropTypes.func,
  tooltip: PropTypes.node,
  tooltipPlacement: PropTypes.string,
  align: PropTypes.oneOf(['left', 'right']),
  countFontSize: PropTypes.number,
  showChevron: PropTypes.bool,
  accent: PropTypes.bool,
  subtitleAfterValue: PropTypes.bool,
  hideIcon: PropTypes.bool,
  reserveProgressRow: PropTypes.bool,
};

export default StatCard;
