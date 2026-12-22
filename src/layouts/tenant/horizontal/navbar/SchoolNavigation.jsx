import { useMediaQuery, Box, Drawer, Container } from '@mui/material';
import Logo from '../../../landlord/shared/logo/Logo';
import SchoolSidebarItems from '../../vertical/sidebar/SchoolSidebarItems';
import { useContext, useState } from 'react';
import { CustomizerContext } from 'src/context/CustomizerContext';
import config from 'src/context/config';

const SchoolNavigation = () => {
  const lgUp = useMediaQuery((theme) => theme.breakpoints.up('lg'));
  const { isLayout, isMobileSidebar, setIsMobileSidebar } = useContext(CustomizerContext);
  const SidebarWidth = config.sidebarWidth;
  // Roles with no sidebar modules at all (e.g. Parent/Learner) would
  // otherwise leave this bar's border + vertical padding as a bare empty
  // strip between the header and the page content — collapse it instead.
  const [hasMenuContent, setHasMenuContent] = useState(true);

  if (lgUp) {
    return (
      <Box
        sx={hasMenuContent ? { borderBottom: '1px solid rgba(0,0,0,0.05)' } : { display: 'none' }}
        py={hasMenuContent ? 2 : 0}
      >
        <Container
          sx={{
            maxWidth: isLayout === 'boxed' ? '1300px !important' : '100%!important',
          }}
        >
          <SchoolSidebarItems onVisibilityChange={setHasMenuContent} />
        </Container>
      </Box>
    );
  }

  return (
    <Drawer
      anchor="left"
      open={isMobileSidebar}
      onClose={() => setIsMobileSidebar(false)}
      variant="temporary"
      slotProps={{
        paper: {
          sx: {
            width: SidebarWidth,
            border: '0 !important',
            boxShadow: (theme) => theme.shadows[8],
          },
        },
      }}
    >
      <Box px={2}>
        <Logo />
      </Box>
      <SchoolSidebarItems />
    </Drawer>
  );
};

export default SchoolNavigation;
