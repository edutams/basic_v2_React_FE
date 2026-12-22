import React from 'react';
import {
  Box,
  Typography,
  Container,
  Stack,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import EduTAMSLogo from 'src/assets/images/logos/EduTAMS.jpeg';
import config from 'src/context/config';

const DashboardFooter = () => {
  const theme = useTheme();

  return (
    <Box
      component="footer"
      sx={{
        py: 3,
        px: 2,
        backgroundColor: theme.palette.background.paper,
        borderTop: `1px solid ${theme.palette.divider}`,
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        minHeight: `${config.footerHeight}px`,
        boxSizing: 'border-box',
        zIndex: 1200,
      }}
    >
      <Container maxWidth="lg" sx={{ marginRight: 0 }}>
        <Box
          display="flex"
          justifyContent="flex-end"
          alignItems="center"
          sx={{ 
            // border: '2px solid red',
           }}
        >
          <Stack direction="row" alignItems="center" spacing={1}>
            <Typography variant="body2" color="textSecondary">
              Powered by
            </Typography>
            <img
              src={EduTAMSLogo}
              alt="EduTAMS Logo"
              style={{
                height: '30px',
                width: 'auto',
              }}
            />
          </Stack>
        </Box>
      </Container>
    </Box>
  );
};

export default DashboardFooter;