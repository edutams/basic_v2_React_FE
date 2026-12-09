import React from 'react';
import { Box, Typography, Button, Grid, Alert } from '@mui/material';
import { useFormik } from 'formik';
import * as yup from 'yup';
import ColorSchemeSelector from './ColorSchemeSelector';

const validationSchema = yup.object({
  primaryColor: yup.string().required('Primary color is required'),
  headerColor: yup.string().nullable(),
});

const ChangeColorScheme = ({ selectedAgent, onSave, onClose }) => {
  const originalColor = selectedAgent?.primaryColor || selectedAgent?.primary_color || '#1976d2';
  const originalHeaderColor =
    selectedAgent?.headerColor || selectedAgent?.header_color || originalColor;

  const formik = useFormik({
    initialValues: { primaryColor: originalColor, headerColor: originalHeaderColor },
    validationSchema,
    enableReinitialize: true,
    onSubmit: (values) => {
      onSave({ ...selectedAgent, primaryColor: values.primaryColor, headerColor: values.headerColor });
      onClose();
    },
  });

  const hasChanged =
    formik.values.primaryColor !== originalColor || formik.values.headerColor !== originalHeaderColor;

  const swatch = (label, color) => (
    <Box
      sx={{
        width: '100%',
        height: 40,
        bgcolor: color,
        borderRadius: 1,
        border: '1px solid #ddd',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Typography variant="caption" sx={{ color: 'white', fontWeight: 'bold' }}>
        {label}: {color}
      </Typography>
    </Box>
  );

  return (
    <Box>
      <Alert severity="info" sx={{ mb: 3 }}>
        Customize the header background and primary color for this agent's dashboard interface.
      </Alert>

      <form onSubmit={formik.handleSubmit}>
        <Grid container spacing={3}>
          <Grid item xs={hasChanged ? 6 : 12}>
            <Typography variant="subtitle2" color="textSecondary" mb={1}>
              Current Colors
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              {swatch('Header', originalHeaderColor)}
              {swatch('Primary', originalColor)}
            </Box>
          </Grid>

          {hasChanged && (
            <Grid item xs={6}>
              <Typography variant="subtitle2" color="textSecondary" mb={1}>
                New Color Preview
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                {swatch('Header', formik.values.headerColor)}
                {swatch('Primary', formik.values.primaryColor)}
              </Box>
            </Grid>
          )}

          <Grid item xs={12}>
            <Typography variant="h6" color="primary" mb={2}>
              Select New Colors
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <ColorSchemeSelector formik={formik} field="headerColor" label="Header Color" />
              </Grid>
              <Grid item xs={12} sm={6}>
                <ColorSchemeSelector formik={formik} field="primaryColor" label="Primary Color" />
              </Grid>
            </Grid>
          </Grid>
        </Grid>

        <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
          <Button variant="contained" size="small" onClick={onClose} color="inherit">
            Cancel
          </Button>
          <Button size="small" type="submit" disabled={!formik.isValid || formik.isSubmitting}>
            Apply Colors
          </Button>
        </Box>
      </form>
    </Box>
  );
};

export default ChangeColorScheme;
