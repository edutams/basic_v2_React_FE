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
  basicSalary: Yup.number().min(0, 'Must be 0 or more').required('Required'),
});

const initialValues = {
  gradeLevel: '',
  category: 'Teaching',
  basicSalary: '',
  housingAllowance: '',
  transportAllowance: '',
  responsibilityAllowance: '',
  otherEarnings: '',
  paye: '',
  pension: '',
  nhis: '',
  unionDues: '',
  otherDeductions: '',
};

const numberField = (label, name, formik, placeholder = '0') => (
  <Grid size={{ xs: 12, sm: 6 }}>
    <Typography sx={{ fontWeight: 600, fontSize: 13.5, mb: 0.75 }}>{label}</Typography>
    <TextField
      fullWidth
      size="small"
      type="number"
      placeholder={placeholder}
      name={name}
      value={formik.values[name]}
      onChange={formik.handleChange}
      onBlur={formik.handleBlur}
      error={formik.touched[name] && Boolean(formik.errors[name])}
      helperText={formik.touched[name] && formik.errors[name]}
      InputProps={{ startAdornment: <InputAdornment position="start">₦</InputAdornment> }}
    />
  </Grid>
);

const AddGradeModal = ({ open, onClose, onSubmit, mode = 'create', grade = null, submitting = false }) => {
  const theme = useTheme();
  const isEdit = mode === 'edit' && grade;

  const formik = useFormik({
    initialValues,
    validationSchema,
    onSubmit: (values) => {
      onSubmit({
        gradeLevel: values.gradeLevel,
        category: values.category,
        basicSalary: Number(values.basicSalary) || 0,
        housingAllowance: Number(values.housingAllowance) || 0,
        transportAllowance: Number(values.transportAllowance) || 0,
        responsibilityAllowance: Number(values.responsibilityAllowance) || 0,
        otherEarnings: Number(values.otherEarnings) || 0,
        paye: Number(values.paye) || 0,
        pension: Number(values.pension) || 0,
        nhis: Number(values.nhis) || 0,
        unionDues: Number(values.unionDues) || 0,
        otherDeductions: Number(values.otherDeductions) || 0,
      });
    },
  });

  useEffect(() => {
    if (open) {
      formik.resetForm({
        values: isEdit
          ? {
              gradeLevel: grade.gradeLevel,
              category: grade.category,
              basicSalary: grade.basicSalary,
              housingAllowance: grade.housingAllowance,
              transportAllowance: grade.transportAllowance,
              responsibilityAllowance: grade.responsibilityAllowance,
              otherEarnings: grade.otherEarnings,
              paye: grade.paye,
              pension: grade.pension,
              nhis: grade.nhis,
              unionDues: grade.unionDues,
              otherDeductions: grade.otherDeductions,
            }
          : initialValues,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mode, grade]);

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
              <Typography sx={{ fontSize: 20, fontWeight: 700 }}>{isEdit ? 'Edit Grade' : 'Add Grade'}</Typography>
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
                placeholder="e.g., GL 15"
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

            <Grid size={12}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mt: 0.5 }}>
                <IconCoin size={15} color="#16A34A" />
                <Typography sx={{ fontWeight: 700, fontSize: 13, color: 'text.secondary' }}>
                  EARNINGS
                </Typography>
              </Box>
            </Grid>
            {numberField('Basic Salary', 'basicSalary', formik)}
            {numberField('Housing Allowance', 'housingAllowance', formik)}
            {numberField('Transport Allowance', 'transportAllowance', formik)}
            {numberField('Responsibility Allowance', 'responsibilityAllowance', formik)}
            {numberField('Other Earnings', 'otherEarnings', formik)}

            <Grid size={12}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mt: 0.5 }}>
                <IconMinusVertical size={15} color="#DC2626" />
                <Typography sx={{ fontWeight: 700, fontSize: 13, color: 'text.secondary' }}>
                  DEDUCTIONS
                </Typography>
              </Box>
            </Grid>
            {numberField('PAYE (10%)', 'paye', formik)}
            {numberField('Pension (8%)', 'pension', formik)}
            {numberField('NHIS (Fixed)', 'nhis', formik)}
            {numberField('Union Dues', 'unionDues', formik)}
            {numberField('Other Deductions', 'otherDeductions', formik)}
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
