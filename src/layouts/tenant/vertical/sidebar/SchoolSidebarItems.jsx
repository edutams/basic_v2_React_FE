import React, { useContext, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Box, List, Typography, useMediaQuery } from '@mui/material';
import NavItem from '../../../landlord/vertical/sidebar/NavItem';
import NavCollapse from '../../../landlord/vertical/sidebar/NavCollapse';
import NavGroup from '../../../landlord/vertical/sidebar/NavGroup/NavGroup';
import { CustomizerContext } from 'src/context/CustomizerContext';
import { useAuth } from 'src/hooks/useAuth';
import tenantApi from '@/api/tenant/tenant_api';
import { usePermissions } from '@/context/TenantContext/permissions';
import {
  IconChartPie,
  IconUsers,
  IconSettings,
  IconTimeline,
  IconAppWindow,
  IconUserCircle,
  IconBook,
  IconClipboardList,
  IconPoint,
  IconCircle,
  IconListCheck,
  IconWallet,
  IconCurrencyDollar,
  IconBuildingBank,
  IconCreditCard,
  IconSchool,
  IconBox,
  IconTool,
  IconClipboardCheck,
  IconCloudUpload,
  IconArrowsShuffle,
  IconEdit,
  IconFileText,
  IconDeviceDesktop,
  IconCircleCheck,
  IconTable,
  IconChartBar,
  IconFileAnalytics,
  IconId,
  IconMessageCircle,
  IconMail,
  IconPlayerPlay,
  IconCalendar,
  IconCalendarTime,
  IconClockHour4,
  IconDoor,
  IconLayoutGrid,
  IconUserSearch,
  IconReceiptRefund,
  IconLayersIntersect,
  IconCashBanknote,
  IconStack2,
  IconReportMoney,
  IconFileInvoice,
  IconBuildingCommunity,
  IconNotebook,
  IconReceipt,
  IconCertificate,
} from '@tabler/icons-react';

const iconMapper = {
  Wallet: IconWallet,
  Cash: IconCurrencyDollar,
  CurrencyDollar: IconCurrencyDollar,
  Settings: IconSettings,
  School: IconSchool,
  Users: IconUsers,
  BuildingBank: IconBuildingBank,
  CreditCard: IconCreditCard,
  ReportAnalytics: IconChartPie,
  ChartBar: IconChartBar,
  ChartPie: IconChartPie,
  FileInvoice: IconFileInvoice,
  UsersPay: IconUsers,
  Package: IconBox,
  Report: IconChartPie,
  Subscription: IconCreditCard,
  History: IconTimeline,
  UsersCog: IconUserCircle,
  Book: IconBook,
  ListCheck: IconListCheck,
  Circle: IconCircle,
  AppWindow: IconAppWindow,
  ClipboardList: IconClipboardList,
  Tool: IconTool,
  ClipboardCheck: IconClipboardCheck,
  CloudUpload: IconCloudUpload,
  Shuffle: IconArrowsShuffle,
  Edit: IconEdit,
  FileText: IconFileText,
  Monitor: IconDeviceDesktop,
  PlayerPlay: IconPlayerPlay,
  BookOpen: IconBook,
  BadgeCheck: IconCircleCheck,
  Table: IconTable,
  FileAnalytics: IconFileAnalytics,
  Id: IconId,
  MessageCircle: IconMessageCircle,
  Mail: IconMail,
  Calendar: IconCalendar,
  CalendarTime: IconCalendarTime,
  ClockHour4: IconClockHour4,
  Door: IconDoor,
  LayoutGrid: IconLayoutGrid,
  UserSearch: IconUserSearch,
  UserCircle: IconUserCircle,
  Category: IconClipboardList,
  ReceiptRefund: IconReceiptRefund,
  LayersIntersect: IconLayersIntersect,
  CashBanknote: IconCashBanknote,
  Stack2: IconStack2,
  ReportMoney: IconReportMoney,
  Timeline: IconTimeline,
  AcademicCap: IconSchool,
  BuildingSchool: IconBuildingCommunity,
  Notebook: IconNotebook,
  Receipt: IconReceipt,
  Certificate: IconCertificate,
};

const SchoolSidebarItems = ({ onVisibilityChange } = {}) => {
  const { pathname } = useLocation();
  const pathDirect = pathname;
  const pathWithoutLastPart = pathname.slice(0, pathname.lastIndexOf('/'));

  const { isSidebarHover, isCollapse, isMobileSidebar, setIsMobileSidebar } =
    useContext(CustomizerContext);

  const lgUp = useMediaQuery((theme) => theme.breakpoints.up('lg'));
  const hideMenu = lgUp ? isCollapse == 'mini-sidebar' && !isSidebarHover : '';

  const { user } = useAuth();
  const { canAny } = usePermissions();
  const [menuItems, setMenuItems] = useState([]);
  // Set only when the backend returns zero modules (plan has nothing
  // checked, or nothing the user has permission for) — see
  // MenuController::getTenantMenuLinks()'s empty-$menuArray branch.
  const [emptyMenuMessage, setEmptyMenuMessage] = useState(null);
  // Accordion-style: only one top-level module stays open at a time.
  const [openModuleId, setOpenModuleId] = useState(null);

  // Recursive function to handle multiple levels of nesting
  const processNestedModules = (subModules) => {
    if (!subModules || subModules.length === 0) return null;

    return subModules.map((sub) => ({
      id: sub.title,
      title: sub.title,
      icon: iconMapper[sub.icon] || IconPoint,
      href: sub.href || '#',
      children:
        sub.subModules && sub.subModules.length > 0 ? processNestedModules(sub.subModules) : null,
    }));
  };

  useEffect(() => {
    const fetchModules = async () => {
      try {
        const response = await tenantApi.get('/tenant-sidebar-modules');
        const packages = response.data?.data || [];

        if (packages.length === 0) {
          setEmptyMenuMessage(response.data?.message || null);
          setMenuItems([]);
          return;
        }

        setEmptyMenuMessage(null);

        const allModules = packages.flatMap((pkg) => pkg.modules);

        const formattedMenu = allModules.map((mod) => ({
          id: mod.title,
          title: mod.title,
          icon: iconMapper[mod.icon] || IconBox,
          href: mod.href || '#',
          children: processNestedModules(mod.subModules),
        }));

        setMenuItems([{ navlabel: true, subheader: 'Modules' }, ...formattedMenu]);
      } catch (error) {
        console.error('Error fetching school sidebar modules:', error);
      }
    };

    fetchModules();
  }, []);

  // menuItems.length alone isn't enough — every item still has to clear the
  // same permission filter the render below applies, and a non-empty list
  // that's entirely permission-gated out (as it is for a Parent/Learner
  // login) renders nothing but the "Modules" subheader label.
  useEffect(() => {
    const hasVisibleItem = menuItems.some((item) => {
      if (item.subheader) return false;
      if (!item.permission) return true;
      if (user?.is_super_admin) return true;
      return canAny(item.permission);
    });
    onVisibilityChange?.(!emptyMenuMessage && hasVisibleItem);
  }, [emptyMenuMessage, menuItems, onVisibilityChange, user, canAny]);

  // Recursively checks whether a module (or any of its nested children)
  // links to the given path.
  const moduleContainsPath = (item, path) => {
    if (!item) return false;
    if (item.href === path) return true;
    return item.children?.some((child) => moduleContainsPath(child, path)) ?? false;
  };

  // Auto-open whichever top-level module contains the current route, and
  // close the rest — mirrors the per-item behavior NavCollapse used to own
  // independently, now centralized so only one module is ever open.
  useEffect(() => {
    const match = menuItems.find(
      (item) => item.children && item.children.length > 0 && moduleContainsPath(item, pathname),
    );
    setOpenModuleId(match ? match.id : null);
  }, [pathname, menuItems]);

  const handleToggleModule = (id) => {
    setOpenModuleId((prev) => (prev === id ? null : id));
  };

  if (emptyMenuMessage) {
    return (
      <Box sx={{ px: 3, pt: 2 }}>
        <Typography variant="body2" color="text.secondary">
          {emptyMenuMessage}
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ px: 3 }}>
      <List sx={{ pt: 0 }} className="sidebarNav">
        {menuItems
          .filter((item) => {
            if (!item.permission) return true;
            if (user?.is_super_admin) return true;
            return canAny(item.permission);
          })
          .map((item) => {
            if (item.subheader) {
              return <NavGroup item={item} hideMenu={hideMenu} key={item.subheader} />;
            } else if (item.children && item.children.length > 0) {
              return (
                <NavCollapse
                  menu={item}
                  pathDirect={pathDirect}
                  hideMenu={hideMenu}
                  pathWithoutLastPart={pathWithoutLastPart}
                  level={1}
                  key={item.id}
                  onClick={() => setIsMobileSidebar(!isMobileSidebar)}
                  controlledOpen={openModuleId === item.id}
                  onToggleOpen={() => handleToggleModule(item.id)}
                />
              );
            } else {
              return (
                <NavItem
                  item={item}
                  key={item.id}
                  pathDirect={pathDirect}
                  hideMenu={hideMenu}
                  onClick={() => setIsMobileSidebar(!isMobileSidebar)}
                />
              );
            }
          })}
      </List>
    </Box>
  );
};

export default SchoolSidebarItems;
