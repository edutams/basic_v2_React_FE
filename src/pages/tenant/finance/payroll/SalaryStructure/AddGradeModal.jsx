import React, { useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogActions,
  Box,
  Grid,
  TextField,
  Button,
  FormControl,
  Select,
  MenuItem,
  Typography,
  IconButton,
  InputAdornment,
  useTheme,
} from '@mui/material';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { IconX, IconCheck, IconStack2, IconCoin, IconMinusVertical } from '@tabler/icons';

const validationSchema = Yup.object({
  gradeLevel: Yup.string().required('Grade level is required'),
  category: Yup.string().required('Category is required'),
});

const numberField = (label, name, formik) => (
  <Grid size={{ xs: 12, sm: 6 }} key={name}>
    <Typography sx={{ fontWeight: 600, fontSize: 13.5, mb: 0.75 }}>{label}</Typography>
    <TextField
      fullWidth
      size="small"
      type="number"
      placeholder="0"
      name={name}
      value={formik.values[name] ?? ''}
      onChange={formik.handleChange}
      onBlur={formik.handleBlur}
      InputProps={{ startAdornment: <InputAdornment position="start">₦</InputAdornment> }}
    />
  </Grid>
);

// Built dynamically from the live component catalog — never a hardcoded
// list of fields, since admins can add/remove components at any time.
const AddGradeModal = ({ open, onClose, onSubmit, mode = 'create', grade = null, components = [], submitting = false }) => {
  const theme = useTheme();
  const isEdit = mode === 'edit' && grade;

  const earningComponents = components.filter((c) => c.category === 'earning');
  const deductionComponents = components.filter((c) => c.category === 'deduction');

  const fieldName = (componentId) => `component_${componentId}`;

  const buildInitialValues = (existingGrade) => {
    const values = {
      gradeLevel: existingGrade?.gradeLevel ?? '',
      category: existingGrade?.category ?? 'Teaching',
    };
    components.forEach((component) => {
      const existing = existingGrade?.components?.find((c) => c.componentId === component.id);
      values[fieldName(component.id)] = existing ? existing.amount : '';
    });
    return values;
  };

  const formik = useFormik({
    initialValues: buildInitialValues(null),
    validationSchema,
    onSubmit: (values) => {
      onSubmit({
        gradeLevel: values.gradeLevel,
        category: values.category,
        components: components.map((component) => ({
          componentId: component.id,
          amount: Number(values[fieldName(component.id)]) || 0,
        })),
      });
    },
  });

  useEffect(() => {
    if (open) {
      formik.resetForm({ values: buildInitialValues(isEdit ? grade : null) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mode, grade, components]);

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" PaperProps={{ sx: { borderRadius: '16px' } }}>
      <form onSubmit={formik.handleSubmit}>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', px: 3, pt: 3, pb: 2 }}>
          <Box sx={{ display: 'flex', gap: 1.5 }}>
            <Box
              sx={{
                width: 44,
                height: 44,
                borderRadius: '12px',
                bgcolor: theme.palette.primary.main,
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <IconStack2 size={22} />
            </Box>
            <Box>
              <Typography sx={{ fontSize: 20, fontWeight: 700 }}>
                {isEdit ? 'Edit Salary Grade' : 'Add Salary Grade'}
              </Typography>
              <Typography sx={{ fontSize: 13.5, color: 'text.secondary', mt: 0.25 }}>
                Define the grade level and its salary components.
              </Typography>
            </Box>
          </Box>
          <IconButton onClick={onClose} size="small">
            <IconX size={20} />
          </IconButton>
        </Box>

        <DialogContent sx={{ pt: 1 }}>
          <Grid container spacing={2.5}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Typography sx={{ fontWeight: 600, fontSize: 13.5, mb: 0.75 }}>
                Grade Level <Box component="span" sx={{ color: 'error.main' }}>*</Box>
              </Typography>
              <TextField
                fullWidth
                size="small"
                placeholder="e.g., Grade 1 Step 1"
                name="gradeLevel"
                value={formik.values.gradeLevel}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                error={formik.touched.gradeLevel && Boolean(formik.errors.gradeLevel)}
                helperText={formik.touched.gradeLevel && formik.errors.gradeLevel}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Typography sx={{ fontWeight: 600, fontSize: 13.5, mb: 0.75 }}>
                Category <Box component="span" sx={{ color: 'error.main' }}>*</Box>
              </Typography>
              <FormControl fullWidth size="small">
                <Select name="category" value={formik.values.category} onChange={formik.handleChange}>
                  <MenuItem value="Teaching">Teaching</MenuItem>
                  <MenuItem value="Non-Teaching">Non-Teaching</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            {earningComponents.length > 0 && (
              <Grid size={12}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mt: 0.5 }}>
                  <IconCoin size={15} color="#15803D" />
                  <Typography sx={{ fontWeight: 800, fontSize: 13, color: '#15803D' }}>EARNINGS</Typography>
                </Box>
              </Grid>
            )}
            {earningComponents.map((component) => numberField(component.name, fieldName(component.id), formik))}

            {deductionComponents.length > 0 && (
              <Grid size={12}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mt: 0.5 }}>
                  <IconMinusVertical size={15} color="#B91C1C" />
                  <Typography sx={{ fontWeight: 800, fontSize: 13, color: '#B91C1C' }}>DEDUCTIONS</Typography>
                </Box>
              </Grid>
            )}
            {deductionComponents.map((component) => numberField(component.name, fieldName(component.id), formik))}
          </Grid>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button variant="outlined" color="inherit" onClick={onClose} sx={{ textTransform: 'none', fontWeight: 600 }}>
            Cancel
          </Button>
          <Button
            variant="contained"
            type="submit"
            disabled={submitting}
            startIcon={<IconCheck size={18} />}
            sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px', px: 2.5 }}
          >
            {isEdit ? 'Save Changes' : 'Save Grade'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default AddGradeModal;
