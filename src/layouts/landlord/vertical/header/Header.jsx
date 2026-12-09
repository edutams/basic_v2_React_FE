import { useState } from 'react';

import { IconButton, Box, AppBar, useMediaQuery, Toolbar, styled, Stack } from '@mui/material';
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import { IconCategory2, IconMenu2, IconMoon, IconSun, IconX } from '@tabler/icons-react';
// import Notifications from './Notification'; // disabled, see below
import Profile from './Profile';
import Search from './Search';
import Language from './Language';
import Navigation from './Navigation';
import MobileRightSidebar from './MobileRightSidebar';
import config from 'src/context/config';
import { useContext } from 'react';
import { useTheme } from '@mui/material/styles';
import { CustomizerContext } from 'src/context/CustomizerContext';
import api from '../../../../api/landlord/landlord_api';
import axios from 'axios';

const Header = () => {
  const lgUp = useMediaQuery((theme) => theme.breakpoints.up('lg'));
  const lgDown = useMediaQuery((theme) => theme.breakpoints.down('lg'));
  const {
    activeMode,
    setActiveMode,
    setIsCollapse,
    isCollapse,
    isMobileSidebar,
    setIsMobileSidebar,
  } = useContext(CustomizerContext);

  const TopbarHeight = config.topbarHeight;

  const theme = useTheme();
  const borderColor = theme.palette.divider;

  const AppBarStyled = styled(AppBar)(({ theme }) => ({
    boxShadow: 'none',
    // Falls back to the normal paper background when no agent color scheme
    // is set. The color itself (--header-bg) is already resolved mode-aware
    // in CustomizerContext (see generatePrimaryPalette).
    backgroundColor: `var(--header-bg, ${theme.palette.background.paper})`,
    justifyContent: 'center',
    backdropFilter: 'blur(4px)',
    zIndex: 1200,
    // Account for sidebar width on large screens
    [theme.breakpoints.up('lg')]: {
      minHeight: TopbarHeight,
      marginLeft:
        isCollapse === 'mini-sidebar' ? `${config.miniSidebarWidth}px` : `${config.sidebarWidth}px`,
    },
    // On smaller screens, full width
    [theme.breakpoints.down('lg')]: {
      minHeight: TopbarHeight,
      marginLeft: 0,
    },
  }));
  const ToolbarStyled = styled(Toolbar)(({ theme }) => ({
    width: '100%',
    color: `var(--header-text, ${theme.palette.text.primary}) !important`,
    paddingLeft: '288px !important',
    paddingRight: '16px !important',
    // On smaller screens, reduce padding
    [theme.breakpoints.down('lg')]: {
      paddingLeft: '18px !important',
    },
  }));

  const CollpaseMenubar = styled(Box)(({ theme }) => ({
    position: 'absolute',
    left: '4px',
    top: '4px',
    right: '4px',
    padding: '7px 15px',
    background: theme.palette.background.paper,
    border: `1px solid ${borderColor}`,
    zIndex: 1,
    borderRadius: '7px',
  }));

  const [isVisible, setIsVisible] = useState(false);

  return (
    <AppBarStyled
      position="fixed"
      color="default"
      sx={{
        ...(lgUp && {
          marginLeft:
            isCollapse === 'mini-sidebar'
              ? `${config.miniSidebarWidth}px`
              : `${config.sidebarWidth}px`,
        }),
      }}
    >
      <ToolbarStyled
        sx={{
          paddingLeft: lgUp
            ? `${(isCollapse === 'mini-sidebar' ? config.miniSidebarWidth : config.sidebarWidth) + 18}px !important`
            : '18px !important',
        }}
      >
        {/* ------------------------------------------- */}
        {/* Toggle Button Sidebar */}
        {/* ------------------------------------------- */}
        <IconButton
          color="inherit"
          aria-label="menu"
          onClick={() => {
            if (lgUp) {
              isCollapse === 'full-sidebar'
                ? setIsCollapse('mini-sidebar')
                : setIsCollapse('full-sidebar');
            } else {
              setIsMobileSidebar(!isMobileSidebar);
            }
          }}
        >
          <IconMenu2 size="21" />
        </IconButton>

        {/* ------------------------------------------- */}
        {/* Search Dropdown */}
        {/* ------------------------------------------- */}
        {lgUp ? (
          <>
            {' '}
            <Search />{' '}
          </>
        ) : null}
        {lgUp ? <>{/* <Navigation /> */}</> : null}

        <Box flexGrow={1} />
        <Stack direction="row" gap={1} alignItems="center">
          {/* ------------------------------------------- */}
          {/* Light/Dark Theme */}
          {/* ------------------------------------------- */}
          <IconButton color="inherit">
            {activeMode === 'light' ? (
              <IconMoon size="21" onClick={() => setActiveMode('dark')} />
            ) : (
              <IconSun size="21" onClick={() => setActiveMode('light')} />
            )}
          </IconButton>

          {/* ------------------------------------------- */}
          {/* Language Dropdown */}
          {/* ------------------------------------------- */}
          {/* {lgUp ? (<> <Language /> </>) : null} */}

          {/* ------------------------------------------- */}
          {/* Notification Dropdown */}
          {/* ------------------------------------------- */}
          {/* Disabled for the agent portal — still the unwired template
              placeholder (fake data, dead /apps/email link). The school
              side got a real implementation (TenantNotification.jsx); this
              is commented out, not deleted, so it's a one-line revert
              once/if the agent portal gets its own real notifications.
          {lgUp ? (
            <>
              {' '}
              <Notifications />{' '}
            </>
          ) : null}
          */}

          {lgDown ? (
            <IconButton color="inherit" onClick={() => setIsVisible(!isVisible)}>
              <IconCategory2 size="21" />
            </IconButton>
          ) : null}

          {lgDown ? <MobileRightSidebar /> : null}

          {/* ------------------------------------------- */}

          <Profile />

          {isVisible && (
            <CollpaseMenubar>
              <Stack direction="row" justifyContent="space-between" spacing={1}>
                <Box display="flex" gap={1}>
                  {/* <Notifications /> — disabled, see comment above */}
                  <Language />
                  <Search />
                </Box>
                <IconButton color="inherit" onClick={() => setIsVisible(!isVisible)}>
                  <IconX size="21" />
                </IconButton>
              </Stack>
            </CollpaseMenubar>
          )}
        </Stack>
      </ToolbarStyled>
    </AppBarStyled>
  );
};

export default Header;
