// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import React, { useContext } from 'react';

// mui imports
import {
  ListItemIcon,
  List,
  styled,
  ListItemText,
  Chip,
  useTheme,
  Typography,
  ListItemButton,
} from '@mui/material';

import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router-dom';

import { CustomizerContext } from 'src/context/CustomizerContext';

const NavItem = ({ item, level, pathDirect, hideMenu, onClick }) => {
  const { isBorderRadius, schoolPalettes } = useContext(CustomizerContext);
  const Icon = item?.icon;
  const theme = useTheme();
  const { t } = useTranslation();
  const itemIcon =
    level > 1 ? <Icon stroke={1.5} size="1rem" /> : <Icon stroke={2.5} size="1.3rem" />;

  // A school's custom sidebar color (if set) makes theme.palette.text.primary
  // an unsafe default — it's a fixed light/dark-mode color with no idea what
  // background it's actually sitting on. schoolPalettes.sidebar is null on
  // the agent/landlord portal (no such concept there) and null for a tenant
  // that hasn't customized its sidebar, so this is a no-op in both of those
  // cases — only overrides when a custom color is genuinely in play.
  const sidebarTextColor = schoolPalettes?.sidebar?.contrastText;
  // A translucent white/black overlay (not an unrelated agent accent color)
  // so the hover state stays sharp against ANY custom sidebar hue — white
  // overlay to lighten a dark sidebar, black overlay to darken a light one,
  // picked by which way the sidebar's own contrast text already leans.
  const sidebarHoverOverlay = schoolPalettes?.sidebar
    ? schoolPalettes.sidebar.contrastText === '#ffffff'
      ? 'rgba(255,255,255,0.16)'
      : 'rgba(0,0,0,0.08)'
    : null;

  const ListItemStyled = styled(ListItemButton)(() => ({
    alignItems: 'flex-start',
    marginBottom: '2px',
    padding: '6px 9px',
    borderRadius: `${isBorderRadius}px`,
    backgroundColor: level > 1 ? 'transparent !important' : 'inherit',
    color:
      level > 1 && pathDirect === item?.href
        ? `${theme.palette.primary.main}!important`
        : (sidebarTextColor ?? theme.palette.text.primary),
    paddingLeft: hideMenu ? '8px' : level > 2 ? `${level * 15}px` : '8px',
    '&:hover': {
      backgroundColor: sidebarHoverOverlay ?? theme.palette.primary.light,
      color: sidebarTextColor ?? theme.palette.primary.main,
    },
    '&.Mui-selected': {
      color: theme.palette.primary.contrastText,
      backgroundColor: theme.palette.primary.main,
      '&:hover': {
        backgroundColor: theme.palette.primary.main,
        color: theme.palette.primary.contrastText,
      },
    },
  }));

  return (
    <List component="li" disablePadding key={item?.id && item.title}>
      <ListItemStyled
        disabled={item?.disabled}
        selected={pathDirect === item?.href}
        onClick={onClick}
        button="true"
        component={item.external ? 'a' : NavLink}
        to={item.href}
        href={item.external ? item.href : ''}
        target={item.external ? '_blank' : ''}
      >
        <ListItemIcon
          sx={{
            minWidth: '36px',
            p: '5px 0 3px',
            color:
              level > 1 && pathDirect === item?.href
                ? `${theme.palette.primary.main}!important`
                : 'inherit',
          }}
        >
          {itemIcon}
        </ListItemIcon>
        <ListItemText
          sx={{ whiteSpace: 'normal', wordBreak: 'break-word', my: 0 }}
          primaryTypographyProps={{ sx: { lineHeight: 1.3 } }}
        >
          {hideMenu ? '' : <>{t(`${item?.title}`)}</>}
          <br />
          {item?.subtitle ? (
            <Typography variant="caption">{hideMenu ? '' : item?.subtitle}</Typography>
          ) : (
            ''
          )}
        </ListItemText>

        {!item?.chip || hideMenu ? null : (
          <Chip
            color={item?.chipColor}
            variant={item?.variant ? item?.variant : 'filled'}
            size="small"
            label={item?.chip}
          />
        )}
      </ListItemStyled>
    </List>
  );
};

export default NavItem;
