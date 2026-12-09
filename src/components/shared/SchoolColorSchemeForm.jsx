import React, { useState } from 'react';
import { Box, Typography, Chip, ClickAwayListener, Paper, Grid } from '@mui/material';
import { HexColorPicker } from 'react-colorful';
import { generatePrimaryPalette } from 'src/theme/Theme';

// Curated, pre-vetted swatch set (adapted from the equivalent V1 "Change
// School Color Scheme" palette) — kept intentionally small rather than a
// free-form picker as the primary interaction, since every swatch here is a
// real brand-usable color. Readable contrast text is computed automatically
// for whichever one is picked (see generatePrimaryPalette), so this stays
// safe even though the swatches themselves aren't hand-paired with a text
// color the way V1's were.
export const CURATED_SWATCHES = [
  '#7db117', '#6c757d', '#3ac47d', '#16aaff',
  '#f7b924', '#d92550', '#eeeeee', '#343a40',
  '#444054', '#794c8a', '#0d6efd', '#20c997',
];

const REGIONS = [
  { key: 'header', label: 'Header Color' },
  {
    key: 'primary',
    label: 'Primary Color (Buttons & Tabs)',
  },
];

const Swatch = ({ color, selected, onClick, title }) => (
  <Box
    onClick={onClick}
    title={title}
    sx={{
      width: 32,
      height: 32,
      borderRadius: '50%',
      bgcolor: color,
      cursor: 'pointer',
      border: selected ? '3px solid' : '1px solid rgba(0,0,0,0.15)',
      borderColor: selected ? 'text.primary' : 'rgba(0,0,0,0.15)',
      boxSizing: 'border-box',
    }}
  />
);

const CustomSwatch = ({ value, onChange }) => {
  const [open, setOpen] = useState(false);
  const isCustom = value && !CURATED_SWATCHES.includes(value);

  return (
    <ClickAwayListener onClickAway={() => setOpen(false)}>
      <Box sx={{ position: 'relative' }}>
        <Box
          onClick={() => setOpen((o) => !o)}
          title="Custom color"
          sx={{
            width: 32,
            height: 32,
            borderRadius: '50%',
            cursor: 'pointer',
            border: isCustom ? '3px solid' : '1px dashed',
            borderColor: isCustom ? 'text.primary' : 'text.disabled',
            boxSizing: 'border-box',
            background: isCustom
              ? value
              : 'conic-gradient(red, yellow, lime, cyan, blue, magenta, red)',
          }}
        />
        {open && (
          <Paper
            elevation={8}
            sx={{
              position: 'absolute',
              zIndex: 1400,
              top: 'calc(100% + 8px)',
              left: 0,
              borderRadius: '12px',
              overflow: 'hidden',
              p: 1.5,
              bgcolor: '#1e1e1e',
              '& .react-colorful': { width: '100%', height: '180px' },
            }}
          >
            <HexColorPicker color={isCustom ? value : '#1976d2'} onChange={onChange} />
          </Paper>
        )}
      </Box>
    </ClickAwayListener>
  );
};

/**
 * Two independently-pickable regions — Header (background only) and
 * Primary (buttons, tabs, and every other themed control across every
 * module page/modal, site-wide) — each a "Default" option (inherit — null)
 * + a curated swatch grid + a custom hex picker. `value` is
 * {header, primary}, each either a hex string or null. `effectiveDefaults`
 * is the resolved fallback color for each region (the agent's primary_color,
 * or the app default) — shown as a live preview when that region is set to
 * "Default" so the user can see what it actually looks like right now.
 */
const SchoolColorSchemeForm = ({ value, onChange, effectiveDefaults = {} }) => {
  return (
    <Grid container spacing={3}>
      {REGIONS.map(({ key, label }) => {
        const current = value?.[key] ?? null;
        const previewColor = current || effectiveDefaults[key] || null;

        return (
          <Grid item xs={12} sm={6} key={key}>
            <Typography variant="subtitle2" sx={{ mb: 1.5 }}>
              {label}
            </Typography>

            <Chip
              label="Default"
              size="small"
              variant={current === null ? 'filled' : 'outlined'}
              color={current === null ? 'primary' : 'default'}
              onClick={() => onChange(key, null)}
              sx={{ mb: 1.5 }}
            />

            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.2, mb: 1.5 }}>
              {CURATED_SWATCHES.map((hex) => (
                <Swatch
                  key={hex}
                  color={hex}
                  title={hex}
                  selected={current === hex}
                  onClick={() => onChange(key, hex)}
                />
              ))}
              <CustomSwatch value={current} onChange={(hex) => onChange(key, hex)} />
            </Box>

            {previewColor && (
              <Box sx={{ display: 'flex', gap: 1 }}>
                {['light', 'dark'].map((mode) => {
                  const modePalette = generatePrimaryPalette(previewColor, mode);
                  return (
                    <Box
                      key={mode}
                      sx={{
                        flex: 1,
                        bgcolor: modePalette.main,
                        color: modePalette.contrastText,
                        borderRadius: 1,
                        px: 1.5,
                        py: 1,
                        fontSize: 12,
                      }}
                    >
                      {mode === 'light' ? 'Light mode' : 'Dark mode'}
                      {current === null ? ' (default)' : ''}
                    </Box>
                  );
                })}
              </Box>
            )}
          </Grid>
        );
      })}
    </Grid>
  );
};

export default SchoolColorSchemeForm;
