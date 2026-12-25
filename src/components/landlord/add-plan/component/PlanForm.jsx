import React, { useState, useEffect } from 'react';
import {
  Box,
  TextField,
  Button,
  MenuItem,
  Select,
  InputLabel,
  FormControl,
  FormHelperText,
  CircularProgress,
} from '@mui/material';

const PlanForm = ({ actionType, selectedPlan, onSubmit, onCancel, loading = false }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    student_limit: '',
    status: '',
  });
  const [errors, setErrors] = useState({});

  const studentLimitOptions = [
    { value: 'Unlimited', label: 'Unlimited (flat price, no band)' },
    { value: '0 - 99', label: '0-99' },
    { value: '1 - 50', label: '1-50' },
    { value: '51 - 99', label: '51-99' },
    { value: '100 - 199', label: '100-199' },
    { value: '200 and above', label: '200 and above' },
  ];

  const statusOptions = [
    { value: 'active', label: 'Active' },
    { value: 'inactive', label: 'Inactive' },
  ];

  useEffect(() => {
    if (actionType === 'update' && selectedPlan) {
      const planData = selectedPlan.data ? JSON.parse(selectedPlan.data) : {};
      setFormData({
        id: selectedPlan.id,
        name: selectedPlan.name || '',
        description: selectedPlan.description || '',
        price: selectedPlan.price || '',
        student_limit: planData.students_limit || selectedPlan.student_limit || '',
        status: selectedPlan.status || '',
      });
      setErrors({});
    }
  }, [actionType, selectedPlan]);

  const validateForm = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Plan name is required';
    if (formData.price === '' || formData.price === null || Number(formData.price) < 0) {
      newErrors.price = 'Price must be zero or a positive number';
    }
    if (!formData.student_limit || formData.student_limit === '')
      newErrors.student_limit = 'Please select a student limit';
    if (!formData.status || formData.status === '') newErrors.status = 'Please select a status';
    return newErrors;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const validationErrors = validateForm();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    onSubmit({
      ...formData,
      price: parseFloat(formData.price) || 0,
    });

    if (actionType === 'create') {
      setFormData({
        name: '',
        description: '',
        price: '',
        student_limit: '',
        status: '',
      });
      setErrors({});
    }
  };

  return (
    <Box
      component="form"
      onSubmit={handleSubmit}
      sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
    >
      <TextField
        label="Plan Name"
        name="name"
        value={formData.name}
        onChange={handleChange}
        required
        fullWidth
        error={!!errors.name}
        helperText={errors.name}
      />

      <TextField
        label="Price (₦)"
        name="price"
        type="number"
        value={formData.price}
        onChange={handleChange}
        required
        fullWidth
        inputProps={{ step: '0.01', min: '0' }}
        error={!!errors.price}
        helperText={errors.price}
      />
      <TextField
        label="Description"
        name="description"
        value={formData.description}
        onChange={handleChange}
        multiline
        rows={3}
        fullWidth
      />
      <FormControl fullWidth error={!!errors.student_limit}>
        <InputLabel>Student Limit</InputLabel>
        <Select
          name="student_limit"
          value={formData.student_limit}
          onChange={handleChange}
          required
        >
          <MenuItem value="" disabled>
            Choose
          </MenuItem>
          {studentLimitOptions.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </Select>
        {errors.student_limit && <FormHelperText>{errors.student_limit}</FormHelperText>}
      </FormControl>
      <FormControl fullWidth error={!!errors.status}>
        <InputLabel>Status</InputLabel>
        <Select name="status" value={formData.status} onChange={handleChange} required>
          <MenuItem value="" disabled>
            Choose
          </MenuItem>
          {statusOptions.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </Select>
        {errors.status && <FormHelperText>{errors.status}</FormHelperText>}
      </FormControl>
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 2 }}>
        <Button
          variant="contained"
          size="small"
          onClick={onCancel}
          color="inherit"
          disabled={loading}
        >
          Cancel
        </Button>
        <Button
          size="small"
          type="submit"
          color="primary"
          startIcon={loading ? <CircularProgress color="inherit" /> : null}
        >
          {actionType === 'create' ? 'Add Plan' : 'Update Plan'}
        </Button>
      </Box>
    </Box>
  );
};

export default PlanForm;
