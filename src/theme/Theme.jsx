import _ from 'lodash';
import { createTheme } from '@mui/material/styles';
import { useContext, useEffect, useMemo } from 'react';
import components from './Components';
import typography from './Typography';
import { shadows, darkshadows } from './Shadows';
import { DarkThemeColors } from './DarkThemeColors';
import { LightThemeColors } from './LightThemeColors';
import { baseDarkTheme, baselightTheme } from './DefaultColors';
import * as locales from '@mui/material/locale';
import { CustomizerContext } from '../context/CustomizerContext';

/**
 * Convert any color format (hex, named, rgb, rgba) to RGB object.
 * Used to dynamically create a primary palette from the organization's primary_color.
 */
const colorToRgb = (color) => {
  // Handle hex colors
  const hexMatch = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(color);
  if (hexMatch) {
    return {
      r: parseInt(hexMatch[1], 16),
      g: parseInt(hexMatch[2], 16),
      b: parseInt(hexMatch[3], 16),
    };
  }

  // Handle rgb/rgba colors
  const rgbMatch = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(color);
  if (rgbMatch) {
    return {
      r: parseInt(rgbMatch[1], 10),
      g: parseInt(rgbMatch[2], 10),
      b: parseInt(rgbMatch[3], 10),
    };
  }

  // Handle named colors by creating a temporary element
  if (typeof document !== 'undefined') {
    const tempElem = document.createElement('div');
    tempElem.style.color = color;
    document.body.appendChild(tempElem);
    const computedColor = window.getComputedStyle(tempElem).color;
    document.body.removeChild(tempElem);

    const computedRgbMatch = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(computedColor);
    if (computedRgbMatch) {
      return {
        r: parseInt(computedRgbMatch[1], 10),
        g: parseInt(computedRgbMatch[2], 10),
        b: parseInt(computedRgbMatch[3], 10),
      };
    }
  }

  return null;
};

const rgbToHsl = (r, g, b) => {
  const rN = r / 255;
  const gN = g / 255;
  const bN = b / 255;
  const max = Math.max(rN, gN, bN);
  const min = Math.min(rN, gN, bN);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rN:
        h = (gN - bN) / d + (gN < bN ? 6 : 0);
        break;
      case gN:
        h = (bN - rN) / d + 2;
        break;
      default:
        h = (rN - gN) / d + 4;
    }
    h /= 6;
  }

  return { h: h * 360, s: s * 100, l: l * 100 };
};

const hslToRgb = (h, s, l) => {
  const hN = h / 360;
  const sN = s / 100;
  const lN = l / 100;

  if (sN === 0) {
    const v = Math.round(lN * 255);
    return { r: v, g: v, b: v };
  }

  const hue2rgb = (p, q, t) => {
    let tN = t;
    if (tN < 0) tN += 1;
    if (tN > 1) tN -= 1;
    if (tN < 1 / 6) return p + (q - p) * 6 * tN;
    if (tN < 1 / 2) return q;
    if (tN < 2 / 3) return p + (q - p) * (2 / 3 - tN) * 6;
    return p;
  };

  const q = lN < 0.5 ? lN * (1 + sN) : lN + sN - lN * sN;
  const p = 2 * lN - q;

  return {
    r: Math.round(hue2rgb(p, q, hN + 1 / 3) * 255),
    g: Math.round(hue2rgb(p, q, hN) * 255),
    b: Math.round(hue2rgb(p, q, hN - 1 / 3) * 255),
  };
};

// WCAG Relative Luminance Calculation
const getRelativeLuminance = (r, g, b) => {
  const rsRGB = r / 255;
  const gsRGB = g / 255;
  const bsRGB = b / 255;

  const R = rsRGB <= 0.03928 ? rsRGB / 12.92 : Math.pow((rsRGB + 0.055) / 1.055, 2.4);
  const G = gsRGB <= 0.03928 ? gsRGB / 12.92 : Math.pow((gsRGB + 0.055) / 1.055, 2.4);
  const B = bsRGB <= 0.03928 ? bsRGB / 12.92 : Math.pow((bsRGB + 0.055) / 1.055, 2.4);

  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
};

const toHex = (value) => {
  const hex = Math.max(0, Math.min(255, value)).toString(16);
  return hex.length === 1 ? '0' + hex : hex;
};

/**
 * Build a palette (main/light/dark/contrastText) from any picked color,
 * mode-aware: a color picked once must stay sensible in BOTH light and dark
 * mode, not just whichever mode it happened to be chosen in. Used for both
 * an agent's own primaryColor and (independently, per region) a school's
 * header/sidebar/body override — fixing it here fixes it everywhere it's
 * used.
 *
 * Rather than using the raw picked color verbatim in dark mode (which can
 * read as an oversaturated, glowing block against dark-mode's generally
 * low-brightness surfaces — the same reason Material Design's own dark
 * theme guidance calls for desaturating accent colors), this clamps
 * lightness/saturation into a sensible range per mode, then computes
 * contrastText via WCAG luminance on the MODE-ADJUSTED color, not the
 * original pick.
 */
const generatePrimaryPalette = (primaryColor, mode = 'light') => {
  if (!primaryColor) return null;

  const rgb = colorToRgb(primaryColor);
  if (!rgb) return null;

  const { h, s, l } = rgbToHsl(rgb.r, rgb.g, rgb.b);

  const clampedL =
    mode === 'dark'
      ? Math.min(Math.max(l, 12), 35) // never near-black, never brighter than a moderate mid-tone
      : Math.min(Math.max(l, 15), 85); // never near-black, never near-white (would vanish on light surfaces)
  const clampedS = mode === 'dark' ? Math.min(s, 55) : s; // slightly desaturate for dark surfaces, reduces eye strain

  const adjustedRgb = hslToRgb(h, clampedS, clampedL);
  const hexColor = `#${toHex(adjustedRgb.r)}${toHex(adjustedRgb.g)}${toHex(adjustedRgb.b)}`;

  const luminance = getRelativeLuminance(adjustedRgb.r, adjustedRgb.g, adjustedRgb.b);
  const isDark = luminance <= 0.5;

  // A SEPARATE variant from `main`, for when this color is the FOREGROUND
  // (button/tab text, an icon, an outlined border) sitting on top of a card
  // surface, rather than the background a contrastText color sits on. `main`
  // is deliberately kept moderate/dim in dark mode so it doesn't glow as a
  // large fill (header/sidebar/contained buttons) — but that same dim value
  // is unreadable as small text on the even-darker card surface beneath it
  // (e.g. an outlined/text button's default, non-hover state). This is
  // lightened further in dark mode, and kept moderate (not too pale) in
  // light mode so it doesn't wash out on a near-white card either.
  const surfaceTextL =
    mode === 'dark' ? Math.min(Math.max(l, 55), 75) : Math.min(Math.max(l, 20), 55);
  const surfaceTextS = mode === 'dark' ? Math.max(clampedS, 40) : clampedS;
  const surfaceTextRgb = hslToRgb(h, surfaceTextS, surfaceTextL);
  const surfaceText = `#${toHex(surfaceTextRgb.r)}${toHex(surfaceTextRgb.g)}${toHex(surfaceTextRgb.b)}`;

  return {
    main: hexColor,
    light: `rgba(${adjustedRgb.r}, ${adjustedRgb.g}, ${adjustedRgb.b}, 0.1)`,
    dark: hexColor,
    contrastText: isDark ? '#ffffff' : '#1E293B',
    surfaceText,
  };
};

/**
 * Build a MUI theme. This is a pure function — no React hooks inside.
 * All context values must be passed explicitly via arguments.
 */
export const BuildTheme = (config = {}, primaryColor = null, activeMode = 'light', isBorderRadius = 7, isCardShadow = true) => {
  const themeOptions = LightThemeColors.find((theme) => theme.name === config.theme);
  const darkthemeOptions = DarkThemeColors.find((theme) => theme.name === config.theme);
  const defaultTheme = activeMode === 'dark' ? baseDarkTheme : baselightTheme;
  const defaultShadow = activeMode === 'dark' ? darkshadows : shadows;
  const themeSelect = activeMode === 'dark' ? darkthemeOptions : themeOptions;
  const baseMode = {
    palette: {
      mode: activeMode,
    },
    shape: {
      borderRadius: isBorderRadius,
    },
    shadows: defaultShadow,
    typography: typography,
  };

  // Build the primary override from the organization's color
  const primaryOverride = primaryColor ? generatePrimaryPalette(primaryColor, activeMode) : null;
  const primaryMerge = primaryOverride ? { palette: { primary: primaryOverride } } : {};

  const theme = createTheme(
    _.merge({}, baseMode, defaultTheme, locales, themeSelect, primaryMerge, {
      direction: config.direction,
    }),
  );
  theme.components = components(theme, isCardShadow);

  return theme;
};

const ThemeSettings = () => {
  const { activeDir, activeTheme, primaryColor, activeMode, isBorderRadius, isCardShadow } = useContext(CustomizerContext);

  const theme = useMemo(
    () =>
      BuildTheme(
        {
          direction: activeDir,
          theme: activeTheme,
        },
        primaryColor,
        activeMode,
        isBorderRadius,
        isCardShadow,
      ),
    [activeDir, activeTheme, primaryColor, activeMode, isBorderRadius, isCardShadow],
  );

  useEffect(() => {
    document.dir = activeDir;
  }, [activeDir]);

  return theme;
};


export { ThemeSettings, generatePrimaryPalette };