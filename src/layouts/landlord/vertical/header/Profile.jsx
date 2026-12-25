// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import React, { useContext, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Box,
  Menu,
  Avatar,
  Typography,
  Divider,
  Button,
  IconButton,
  Stack,
  useMediaQuery,
} from '@mui/material';
import * as dropdownData from './data';
import { useTheme } from '@mui/material/styles';
import { useAuth } from '@/hooks/useAuth';
import { useNotification } from '@/hooks/useNotification';
import user1 from '@/assets/images/users/1.jpg';
import { CustomizerContext } from 'src/context/CustomizerContext';

// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore

import {
  IconChevronDown,
  IconCreditCard,
  IconCurrencyDollar,
  IconMail,
  IconShield,
  IconLogout,
  IconBuildingBank,
} from '@tabler/icons-react';

const Profile = () => {
  const [anchorEl2, setAnchorEl2] = useState(null);
  const { user, logout } = useAuth();

  const navigate = useNavigate();
  const notify = useNotification();

  const handleClick2 = (event) => {
    setAnchorEl2(event.currentTarget);
  };
  const handleClose2 = () => {
    setAnchorEl2(null);
  };

  const handleLogout = async () => {
    try {
      const result = await logout();
      if (result.success) {
        notify.success('Logged out successfully', 'Goodbye!');
        navigate('/agent/login');
      } else {
        notify.error('Logout failed', 'Error');
      }
    } catch (error) {
      notify.error('An error occurred during logout', 'Error');
    }
    handleClose2();
  };

  const lgUp = useMediaQuery((theme) => theme.breakpoints.up('lg'));

  const theme = useTheme();
  const primary = theme.palette.primary.main;
  const primarylight = theme.palette.primary.light;
  const error = theme.palette.error.main;
  const errorlight = theme.palette.error.light;
  const success = theme.palette.success.main;
  const successlight = theme.palette.success.light;

  const { schoolPalettes } = useContext(CustomizerContext);
  const headerTextColor = schoolPalettes?.header?.contrastText;
  const profileButtonTextColor = headerTextColor ?? theme.palette.text.primary;

  const profileButtonBg = headerTextColor
    ? headerTextColor === '#ffffff'
      ? 'rgba(255,255,255,0.14)'
      : 'rgba(0,0,0,0.08)'
    : theme.palette.action.hover;

  const profileButtonHoverBg = headerTextColor
    ? headerTextColor === '#ffffff'
      ? 'rgba(255,255,255,0.22)'
      : 'rgba(0,0,0,0.14)'
    : theme.palette.action.selected;

  // Get user display name and email
  const displayUser = user?.user || user;
  const displayName = displayUser?.full_name;
  const firstName = displayName.split(' ')[0];
  const userEmail = displayUser?.email || 'user@example.com';
  const userAvatar = displayUser?.avatar || user1;
  const organizationId = displayUser?.organization?.id;
  const isRootOrganization = displayUser?.organization?.access_level === 1;

  /*profile data*/
  const profiledata = [
    {
      to: '/pages/account-settings',
      title: 'My Profile',
      subtitle: 'Account Settings',
      icon: <IconCurrencyDollar width="20" height="20" />,
      color: primary,
      lightcolor: primarylight,
    },
    // Root has no "sub agent" list it appears in to click into its own
    // profile from (the Partner list only shows its sub-organizations), so
    // without this it has no UI path at all to its own Bank Account Details
    // tab — unlike every other access level, which reaches that same tab via
    // its own /dashboard (AgentDashboard already resolves to the logged-in
    // user's own organization id).
    ...(isRootOrganization && organizationId
      ? [
          {
            to: `/view/${organizationId}`,
            title: 'My Organization',
            subtitle: 'Bank Account & Profile',
            icon: <IconBuildingBank width="20" height="20" />,
            color: success,
            lightcolor: successlight,
          },
        ]
      : []),
  ];

  return (
    <Box display="flex" gap={1}>
      {lgUp ? <Divider orientation="vertical" variant="middle" /> : null}

      <Button
        variant="text"
        size="small"
        aria-label="menu"
        aria-controls="msgs-menu"
        aria-haspopup="true"
        sx={{
          bgcolor: profileButtonBg,
          color: profileButtonTextColor,
          '&:hover': { bgcolor: profileButtonHoverBg },
          ...(typeof anchorEl2 === 'object' && { borderRadius: '9px' }),
        }}
        onClick={handleClick2}
      >
        <Avatar
          src={userAvatar}
          alt={'ProfileImg'}
          sx={{
            width: 30,
            height: 30,
          }}
        />
        <Box
          sx={{
            display: {
              xs: 'none',
              sm: 'flex',
            },
            alignItems: 'center',
          }}
        >
          <Typography color="textprimary" variant="h5" fontWeight="400" sx={{ ml: 1 }}>
            Hi,
          </Typography>
          <Typography
            variant="h5"
            fontWeight="700"
            sx={{
              ml: 1,
            }}
          >
            {firstName}
          </Typography>
          <IconChevronDown width="20" height="20" />
        </Box>
      </Button>
      {/* ------------------------------------------- */}
      {/* Message Dropdown */}
      {/* ------------------------------------------- */}
      <Menu
        id="msgs-menu"
        anchorEl={anchorEl2}
        keepMounted
        open={Boolean(anchorEl2)}
        onClose={handleClose2}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        sx={{
          '& .MuiMenu-paper': {
            width: '360px',
            p: 4,
            pb: 2,
          },
        }}
      >
        <Typography variant="h4">User Profile</Typography>
        <Stack direction="row" py={3} spacing={2} alignItems="center">
          <Avatar src={userAvatar} alt={'ProfileImg'} sx={{ width: 95, height: 95 }} />
          <Box>
            <Typography variant="h4" fontWeight={500} color="textPrimary">
              {displayName}
            </Typography>
            {/* <Typography variant="h6" color="textSecondary">
              {user?.role || 'User'}
            </Typography> */}
            <Typography
              variant="subtitle2"
              color="textSecondary"
              display="flex"
              alignItems="center"
              gap={1}
            >
              <IconMail width="18" height="18" />
              {userEmail}
            </Typography>
          </Box>
        </Stack>
        <Divider />

        {profiledata.map((prf) => (
          <Box key={prf.title}>
            <Box sx={{ py: 2, px: 0 }} className="hover-text-primary">
              <Link to={prf.to}>
                <Stack direction="row" spacing={2}>
                  <Box
                    display="flex"
                    alignItems="center"
                    justifyContent="center"
                    flexShrink="0"
                    sx={{
                      bgcolor: prf.lightcolor,
                      color: prf.color,
                      boxShadow: 'none',
                      minWidth: '50px',
                      width: '45px',
                      height: '45px',
                      borderRadius: '10px',
                    }}
                  >
                    {prf.icon}
                  </Box>
                  <Box>
                    <Typography
                      variant="h5"
                      className="text-hover"
                      color="textPrimary"
                      noWrap
                      sx={{
                        width: '240px',
                      }}
                    >
                      {prf.title}
                    </Typography>
                    <Typography
                      color="textSecondary"
                      variant="h6"
                      sx={{
                        width: '240px',
                      }}
                      noWrap
                    >
                      {prf.subtitle}
                    </Typography>
                  </Box>
                </Stack>
              </Link>
            </Box>
          </Box>
        ))}

        <Box mt={2}>
          <Button
            variant="contained"
            size="small"
            color="secondary"
            fullWidth
            onClick={handleLogout}
            startIcon={<IconLogout width="18" height="18" />}
          >
            Logout
          </Button>
        </Box>
      </Menu>
    </Box>
  );
};

export default Profile;
