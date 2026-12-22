import React, { useState } from 'react';
import {
  Box,
  Typography,
  Chip,
  ClickAwayListener,
  Paper,
  Grid,
  TextField,
  InputAdornment,
} from '@mui/material';
import { HexColorPicker } from 'react-colorful';
import { generatePrimaryPalette } from 'src/theme/Theme';

const REGIONS = [
  { key: 'header', label: 'Header Color' },
  {
    key: 'primary',
    label: 'Primary Color (Buttons & Tabs)',
  },
];

/**
 * Hex text field + swatch adornment + popup color picker, matching the
 * agent side's `ColorSchemeSelector` pixel-for-pixel (same TextField
 * layout, same dark popup panel, same "Hex" readout row) so the two
 * color-scheme pickers look identical across the agent and school UIs.
 * Unlike the agent version this one is driven by a plain (value, onChange)
 * pair instead of formik, and `value` may be null (region left on "Default").
 */
const ColorHexField = ({ value, onChange, label }) => {
  const [open, setOpen] = useState(false);
  const hex = value || '';
  const displayValue = hex.startsWith('#') ? hex.slice(1) : hex;

  const handleHexInput = (e) => {
    const raw = e.target.value.slice(0, 6);
    onChange(raw ? `#${raw}` : null);
  };

  return (
    <ClickAwayListener onClickAway={() => setOpen(false)}>
      <Box sx={{ position: 'relative' }}>
        <TextField
          fullWidth
          size="small"
          label={label}
          value={displayValue.toUpperCase()}
          onChange={handleHexInput}
          onFocus={() => setOpen(true)}
          placeholder="e.g. 3949AB"
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Box
                  onClick={() => setOpen(true)}
                  sx={{
                    width: 22,
                    height: 22,
                    borderRadius: '4px',
                    bgcolor: hex.length >= 4 ? hex : '#e0e0e0',
                    border: '1px solid rgba(0,0,0,0.15)',
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                />
                <Typography variant="body2" sx={{ ml: 0.5, color: 'text.secondary' }}>
                  #
                </Typography>
              </InputAdornment>
            ),
          }}
          sx={{ '& .MuiOutlinedInput-root': { fontFamily: 'monospace', fontSize: '13px' } }}
        />

        {open && (
          <Paper
            elevation={8}
            sx={{
              mt: 1,
              borderRadius: '12px',
              overflow: 'hidden',
              p: 1.5,
              bgcolor: '#1e1e1e',
              '& .react-colorful': { width: '100%', height: '220px' },
              '& .react-colorful__saturation': { borderRadius: '8px 8px 0 0' },
              '& .react-colorful__hue': { height: '14px', borderRadius: '8px', mt: '10px' },
              '& .react-colorful__pointer': { width: '20px', height: '20px', borderWidth: '3px' },
            }}
          >
            <HexColorPicker
              color={hex.length >= 4 ? hex : '#3949ab'}
              onChange={(color) => onChange(color)}
            />
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1.5, px: 0.5 }}>
              <Box sx={{ bgcolor: '#2d2d2d', borderRadius: '6px', px: 1.5, py: 0.6 }}>
                <Typography
                  variant="caption"
                  sx={{ color: '#fff', fontFamily: 'monospace', fontSize: '13px', fontWeight: 600 }}
                >
                  Hex
                </Typography>
              </Box>
              <Box sx={{ bgcolor: '#2d2d2d', borderRadius: '6px', px: 1.5, py: 0.6, flex: 1 }}>
                <Typography variant="caption" sx={{ color: '#fff', fontFamily: 'monospace', fontSize: '13px' }}>
                  {displayValue.toUpperCase() || '------'}
                </Typography>
              </Box>
            </Box>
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
 * + the agent-style hex field/picker. `value` is {header, primary}, each
 * either a hex string or null. `effectiveDefaults` is the resolved fallback
 * color for each region (the agent's primary_color, or the app default) —
 * shown as a live preview when that region is set to "Default" so the user
 * can see what it actually looks like right now.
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

            <Box sx={{ mb: 1.5 }}>
              <ColorHexField value={current} onChange={(hex) => onChange(key, hex)} label={label} />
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
