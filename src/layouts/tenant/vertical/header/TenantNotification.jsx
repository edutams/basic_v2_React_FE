import { useContext, useEffect, useState } from 'react';
import {
  IconButton,
  Box,
  Badge,
  Menu,
  MenuItem,
  Typography,
  Button,
  Stack,
  Divider,
  Skeleton,
} from '@mui/material';
import { IconBell, IconBellOff } from '@tabler/icons-react';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import Scrollbar from 'src/components/custom-scroll/Scrollbar';
import { TenantAuthContext } from 'src/context/TenantContext/auth';
import notificationsApi from '@/api/tenant/notifications/notificationsApi';
import { getEcho, leaveChannel } from '@/utils/echo';

dayjs.extend(relativeTime);

/**
 * The school-facing header bell — real data, unlike the landlord template's
 * placeholder (src/layouts/landlord/vertical/header/Notification.jsx, still
 * used as-is by the landlord/agent portal headers; this is a separate
 * component, not a rewire, so the agent side is untouched). Backed by
 * in_app_notifications via TemplatedNotification's 'in_app' channel — every
 * role (teacher, non-teaching staff, bursar, admin, parent) gets whichever
 * of the 44 messaging templates already targets them.
 *
 * Live, not polled: the badge count fetch also hands back this user's Echo
 * channel name (NewInAppNotificationEvent, same per-user/UUID convention as
 * ChatEvent), and InAppChannel broadcasts on it the moment a new row is
 * written. Falls back to a one-time fetch with no live updates if
 * VITE_PUSHER_APP_KEY isn't set (see getEcho()), same as chat.
 */
const TenantNotification = () => {
  const { isAuthenticated, user } = useContext(TenantAuthContext);

  const [anchorEl, setAnchorEl] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [listLoading, setListLoading] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      setUnreadCount(0);
      setNotifications([]);
      return undefined;
    }

    let channelName = null;

    notificationsApi
      .unreadCount()
      .then((res) => {
        setUnreadCount(res.data?.count ?? 0);

        channelName = res.data?.channel ?? null;
        const echo = getEcho();
        if (!echo || !channelName) return;

        echo.channel(channelName).listen('.App\\Events\\NewInAppNotificationEvent', ({ count }) => {
          setUnreadCount(count ?? 0);
        });
      })
      .catch(() => {});

    return () => {
      if (channelName) leaveChannel(channelName);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user?.id]);

  const handleOpen = (event) => {
    setAnchorEl(event.currentTarget);
    setListLoading(true);
    notificationsApi
      .list({ per_page: 20 })
      .then((res) => setNotifications(res.data?.data?.data ?? []))
      .catch(() => setNotifications([]))
      .finally(() => setListLoading(false));
  };

  const handleClose = () => setAnchorEl(null);

  const handleRowClick = (notification) => {
    if (!notification.read_at) {
      notificationsApi
        .markRead(notification.id)
        .then(() => {
          setUnreadCount((prev) => Math.max(0, prev - 1));
          setNotifications((prev) =>
            prev.map((n) =>
              n.id === notification.id ? { ...n, read_at: dayjs().toISOString() } : n,
            ),
          );
        })
        .catch(() => {});
    }
  };

  const handleMarkAllRead = () => {
    notificationsApi
      .markAllRead()
      .then(() => {
        setUnreadCount(0);
        setNotifications((prev) =>
          prev.map((n) => ({ ...n, read_at: n.read_at ?? dayjs().toISOString() })),
        );
      })
      .catch(() => {});
  };

  return (
    <Box>
      <IconButton
        size="large"
        aria-label={`show ${unreadCount} new notifications`}
        color="inherit"
        aria-controls="notifications-menu"
        aria-haspopup="true"
        sx={{ color: 'inherit' }}
        // sx={{ color: anchorEl ? 'secondary.main' : 'text.primary' }}
        onClick={handleOpen}
      >
        <Badge badgeContent={unreadCount} max={99} color="secondary">
          <IconBell width="21" height="22" strokeWidth="2" />
        </Badge>
      </IconButton>

      <Menu
        id="notifications-menu"
        anchorEl={anchorEl}
        keepMounted
        open={Boolean(anchorEl)}
        onClose={handleClose}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        sx={{
          '& .MuiMenu-paper': { width: '385px' },
          '& .MuiList-padding': { p: '20px' },
        }}
      >
        <Stack direction="row" pb={2} alignItems="center" justifyContent="space-between">
          <Typography variant="h4">Notifications</Typography>
          {notifications.length > 0 && (
            <Button size="small" onClick={handleMarkAllRead} sx={{ fontSize: '0.75rem' }}>
              Mark all as read
            </Button>
          )}
        </Stack>
        <Scrollbar sx={{ height: '385px' }}>
          {listLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <Box key={i} sx={{ py: 1.5 }}>
                <Skeleton variant="text" width="80%" height={22} />
                <Skeleton variant="text" width="95%" height={18} />
                <Skeleton variant="text" width="30%" height={16} />
              </Box>
            ))
          ) : notifications.length === 0 ? (
            <Stack alignItems="center" justifyContent="center" spacing={1} sx={{ py: 6 }}>
              <IconBellOff size={32} color="#9CA3AF" />
              <Typography color="textSecondary" variant="body2">
                You're all caught up
              </Typography>
            </Stack>
          ) : (
            notifications.map((notification) => (
              <Box key={notification.id}>
                <MenuItem sx={{ py: 1.5, px: 0 }} onClick={() => handleRowClick(notification)}>
                  <Box sx={{ width: '100%' }}>
                    <Typography
                      variant="subtitle2"
                      fontWeight={notification.read_at ? 400 : 700}
                      noWrap
                    >
                      {notification.title || 'Notification'}
                    </Typography>
                    <Typography
                      color="textSecondary"
                      variant="body2"
                      sx={{ whiteSpace: 'normal', wordBreak: 'break-word' }}
                    >
                      {notification.body}
                    </Typography>
                    <Typography color="textSecondary" variant="caption">
                      {dayjs(notification.created_at).fromNow()}
                    </Typography>
                  </Box>
                </MenuItem>
                <Divider style={{ marginTop: 0, marginBottom: 0 }} />
              </Box>
            ))
          )}
        </Scrollbar>
      </Menu>
    </Box>
  );
};

export default TenantNotification;
