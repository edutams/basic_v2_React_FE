import React, { useContext, useState } from 'react';
import {
  IconButton,
  Box,
  AppBar,
  useMediaQuery,
  Toolbar,
  styled,
  Stack,
  Typography,
  Avatar,
} from '@mui/material';
import { IconMenu2, IconMoon, IconSun, IconArrowLeft, IconSchool } from '@tabler/icons-react';
import config from 'src/context/config';
import { useTheme } from '@mui/material/styles';
import { CustomizerContext } from 'src/context/CustomizerContext';
import Search from '../../../landlord/vertical/header/Search';
import Language from '../../../landlord/vertical/header/Language';
import Notifications from '../../../landlord/vertical/header/Notification';
import Profile from './TenantProfile';
import { TenantAuthContext } from '../../../../context/TenantContext/auth';

const SchoolHeader = () => {
  const lgUp = useMediaQuery((theme) => theme.breakpoints.up('lg'));
  const {
    activeMode,
    setActiveMode,
    setIsCollapse,
    isCollapse,
    isMobileSidebar,
    setIsMobileSidebar,
    isLayout,
    schoolPalettes,
  } = useContext(CustomizerContext);
  // null on an agent-portal header (no such concept there) and for a
  // tenant with no custom header color — only overrides the fixed
  // theme.palette.text.* defaults when a custom header color is genuinely
  // in play, same pattern as the sidebar's NavItem/NavCollapse/NavGroup.
  const headerTextColor = schoolPalettes?.header?.contrastText;
  const headerSecondaryTextColor = headerTextColor ? `${headerTextColor}cc` : undefined;

  const { tenantInfo } = useContext(TenantAuthContext);

  const schoolLogo = tenantInfo?.school_logo || null;
  const schoolName = tenantInfo?.school_name || tenantInfo?.name || tenantInfo?.tenant_name || null;
  const academicSession = tenantInfo?.academic_session ?? null;
  const academicTerm = tenantInfo?.academic_term ?? null;
  const academicWeek = tenantInfo?.academic_week ?? null;

  const TopbarHeight = config.topbarHeight;
  const theme = useTheme();

  const AppBarStyled = styled(AppBar)(({ theme }) => ({
    boxShadow: 'none',
    // Falls back to the normal paper background when no school color
    // scheme is set. The color itself (--header-bg) is already resolved
    // mode-aware in CustomizerContext (see generatePrimaryPalette), so this
    // never needs its own light/dark branching here.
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

        {lgUp ? (
          <Stack direction="row" spacing={2} alignItems="center">
            <Search />
            {tenantInfo && (
              <Stack direction="column" spacing={0.5} alignItems="flex-start">
                <Stack direction="row" spacing={1} alignItems="center">
                  <Avatar
                    src={schoolLogo || undefined}
                    alt={schoolName || 'School Logo'}
                    variant="rounded"
                    sx={{
                      width: 36,
                      height: 36,
                      bgcolor: schoolLogo ? 'transparent' : 'grey.200',
                    }}
                  >
                    {!schoolLogo && <IconSchool size={22} color="#9e9e9e" />}
                  </Avatar>
                  {schoolName && (
                    <Typography
                      variant="h6"
                      fontWeight={600}
                      sx={{
                        color: headerTextColor ?? 'text.primary',
                        display: { xs: 'none', sm: 'block' },
                        whiteSpace: 'normal',
                        wordBreak: 'break-word',
                        // maxWidth: 350,
                      }}
                    >
                      {schoolName}
                    </Typography>
                  )}
                </Stack>
              </Stack>
            )}
          </Stack>
        ) : null}
        <Box flexGrow={1} />

        {tenantInfo && (
          <Box sx={{ mr: 2, display: { xs: 'none', md: 'block' } }}>
            <Stack spacing={0} sx={{ lineHeight: 1.2 }}>
              <Typography variant="caption" sx={{ color: headerSecondaryTextColor ?? 'text.secondary', fontSize: '0.7rem' }}>
                Active Term
              </Typography>

              <Typography
                variant="body2"
                sx={{
                  color: headerTextColor ?? 'text.primary',
                  fontSize: '0.75rem',
                  fontWeight: 500,
                  whiteSpace: 'nowrap',
                }}
              >
                {academicSession || 'No Active Session'} | {academicTerm || 'No active term'} |{' '}
                {academicWeek || 'No active week'}
              </Typography>
            </Stack>
          </Box>
        )}

        <Stack direction="row" gap={1} alignItems="center">
          <IconButton color="inherit">
            {activeMode === 'light' ? (
              <IconMoon size="21" onClick={() => setActiveMode('dark')} />
            ) : (
              <IconSun size="21" onClick={() => setActiveMode('light')} />
            )}
          </IconButton>

          {/* <Language /> */}
          <Notifications />
          <Profile />

          {isVisible && (
            <CollpaseMenubar>
              <Stack direction="row" justifyContent="space-between" spacing={1}>
                <Box display="flex" gap={1}>
                  <Notifications />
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

export default SchoolHeader;
