import React, { useState, useEffect, useCallback } from 'react';
import {
  Typography,
  Box,
  TextField,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Divider,
  InputAdornment,
  CircularProgress,
  Avatar,
  Chip,
  IconButton,
  Alert,
} from '@mui/material';
import {
  Search as SearchIcon,
  Close as CloseIcon,
  Person as PersonIcon,
} from '@mui/icons-material';
import ReusableModal from '@/components/shared/ReusableModal';
import PropTypes from 'prop-types';
import { useFormik } from 'formik';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { getClassArms, getClassesWithDivisions } from '@/api/tenant/set-up/tenant-setup';
import { fetchActiveCategories } from '@/api/tenant/bursary/bursarySettingsApi';
import learnerApi from '@/api/tenant/learners/learnerApi';
import { useNotification } from '@/hooks/useNotification';
import dayjs from 'dayjs';
import { Camera as CameraIcon } from '@mui/icons-material';

const LIST_HEIGHT = 160;

const ParentRow = ({ parent, onClick, showRemove, onRemove }) => {
  const name =
    parent.name || `${parent.user?.fname || ''} ${parent.user?.lname || ''}`.trim() || '—';
  const idCode = parent.user_id_code || parent.user?.user_id || '—';
  const relationship = parent.relationship
    ? parent.relationship.charAt(0).toUpperCase() + parent.relationship.slice(1)
    : '—';

  return (
    <Box
      onClick={onClick}
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        px: 1.5,
        py: 0.75,
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 2,
        bgcolor: 'background.paper',
        cursor: onClick ? 'pointer' : 'default',
        flexShrink: 0,
        '&:hover': onClick ? { bgcolor: 'primary.lighter', borderColor: 'primary.main' } : {},
      }}
    >
      <Avatar sx={{ width: 28, height: 28, bgcolor: 'primary.light' }}>
        <PersonIcon sx={{ fontSize: 16 }} />
      </Avatar>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="body2" fontWeight={500} noWrap>
          {name}
        </Typography>
        <Typography variant="caption" color="text.secondary" noWrap>
          ID: {idCode}
        </Typography>
      </Box>
      <Chip label={relationship} size="small" />
      {showRemove && (
        <IconButton
          size="small"
          color="error"
          onClick={(e) => {
            e.stopPropagation();
            onRemove(parent.user_id);
          }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      )}
    </Box>
  );
};

const AddLearnerModal = ({
  open,
  onClose,
  programme_class_id,
  className,
  onSave,
  isLoading = false,
  showLinkParents = false,
  isEdit = false,
  initialValues = null,
}) => {
  const notify = useNotification();
  const [classArms, setClassArms] = useState([]);
  const [allClasses, setAllClasses] = useState([]);
  const [paymentCategories, setPaymentCategories] = useState([]);

  const [parentSearch, setParentSearch] = useState('');
  const [parentResults, setParentResults] = useState([]);
  const [parentSearching, setParentSearching] = useState(false);
  const [linkedParents, setLinkedParents] = useState([]);

  // Photo — edit mode only. Uploads immediately on file pick (a standalone
  // "update photo only" action living inside the edit modal), independent
  // of the rest of the form's Save Changes button.
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [photoUploading, setPhotoUploading] = useState(false);
  const photoInputRef = React.useRef(null);

  useEffect(() => {
    if (open) setAvatarUrl(initialValues?.avatar ?? null);
  }, [open, initialValues]);

  // Payment category options for a new learner — admin picks one instead of
  // every learner being silently registered under "New Student Category".
  useEffect(() => {
    if (!open || isEdit) return;
    fetchActiveCategories()
      .then((res) => setPaymentCategories(res?.data ?? []))
      .catch(() => setPaymentCategories([]));
  }, [open, isEdit]);

  const defaultPaymentCategoryId =
    paymentCategories.find((c) => c.code === 'new')?.id ?? paymentCategories[0]?.id ?? '';

  const handlePhotoSelected = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !initialValues?.user_id) return;

    setPhotoUploading(true);
    try {
      const res = await learnerApi.updatePhoto(initialValues.user_id, file);
      setAvatarUrl(res?.data?.data?.avatar || null);
      notify.success('Photo updated successfully');
    } catch (err) {
      notify.error(err?.response?.data?.message || 'Failed to update photo');
    } finally {
      setPhotoUploading(false);
    }
  };

  // load flat class list when no programme_class_id is pre-supplied
  useEffect(() => {
    if (programme_class_id || !open) return;
    getClassesWithDivisions()
      .then((data) => {
        const flat = [];
        (data || []).forEach((div) =>
          (div.programmes || []).forEach((prog) =>
            (prog.classes || []).forEach((cls) => {
              if (cls.status === 'active') {
                flat.push({
                  // id: cls.id, pivot_
                  id: cls.pivot?.id,
                  label: `${prog.programme_code} - ${cls.class_code}`,
                });
              }
            }),
          ),
        );
        setAllClasses(flat);
      })
      .catch(console.error);
  }, [open, programme_class_id]);

  // load arms whenever the effective programme_class_id changes
  const fetchArms = async (id) => {
    if (!id) {
      setClassArms([]);
      return;
    }
    try {
      const response = await getClassArms(id);
      setClassArms(response?.data?.data || response?.data || response || []);
    } catch (error) {
      console.error('Failed to fetch arms:', error);
    }
  };

  useEffect(() => {
    if (programme_class_id) fetchArms(programme_class_id);
  }, [programme_class_id]);

  const formik = useFormik({
    initialValues:
      isEdit && initialValues
        ? {
            learner_id: initialValues.learner_id ?? '',
            programme_class_id: initialValues.programme_class_id ?? programme_class_id ?? '',
            class_arm_id: initialValues.class_arm_id ?? '',
            last_name: initialValues.last_name ?? '',
            first_name: initialValues.first_name ?? '',
            middle_name: initialValues.middle_name ?? '',
            gender: initialValues.gender ?? '',
            date_of_birth: initialValues.date_of_birth ? dayjs(initialValues.date_of_birth) : null,
          }
        : {
            learner_id: '',
            programme_class_id: programme_class_id || '',
            class_arm_id: '',
            last_name: '',
            first_name: '',
            middle_name: '',
            gender: '',
            date_of_birth: null,
            bursary_payment_category_id: defaultPaymentCategoryId,
          },
    enableReinitialize: true,
    onSubmit: (values) => {
      onSave(
        values,
        linkedParents.map((p) => p.user_id),
      );
      onClose();
    },
  });

  useEffect(() => {
    if (open) {
      formik.resetForm();
      setClassArms([]);
      setParentSearch('');
      setParentResults([]);
      setLinkedParents([]);
      const effectiveClassId = isEdit ? initialValues?.programme_class_id : programme_class_id;
      if (effectiveClassId) fetchArms(effectiveClassId);
    }
  }, [open]);

  const handleClassChange = (e) => {
    formik.setFieldValue('programme_class_id', e.target.value);
    formik.setFieldValue('class_arm_id', '');
    fetchArms(e.target.value);
  };

  const handleParentSearch = useCallback(async () => {
    if (!parentSearch.trim()) return;
    try {
      setParentSearching(true);
      const res = await learnerApi.searchGuardians({ search: parentSearch.trim() });
      const data = res?.data?.data ?? [];
      if (data.length === 0) notify.info('No parents found');
      setParentResults(data);
    } catch {
      notify.error('Search failed');
      setParentResults([]);
    } finally {
      setParentSearching(false);
    }
  }, [parentSearch]);

  const handleAddParent = (p) => {
    if (!linkedParents.some((lp) => lp.user_id === p.user_id))
      setLinkedParents((prev) => [...prev, p]);
  };
  const handleRemoveParent = (uid) =>
    setLinkedParents((prev) => prev.filter((p) => p.user_id !== uid));

  const isValid =
    formik.values.learner_id &&
    formik.values.last_name &&
    formik.values.first_name &&
    formik.values.gender &&
    formik.values.programme_class_id &&
    formik.values.class_arm_id &&
    (isEdit || formik.values.bursary_payment_category_id);

  const renderTitle = () => {
    if (isEdit) return 'Edit Learner';
    return programme_class_id ? (
      <>
        Add New Learner —{' '}
        <Typography component="span" color="primary" fontWeight={600}>
          {className}
        </Typography>
      </>
    ) : (
      'Add New Learner'
    );
  };

  return (
    <ReusableModal open={open} onClose={onClose} title={renderTitle()} size="large">
      <LocalizationProvider dateAdapter={AdapterDayjs}>
        <Box component="form" onSubmit={formik.handleSubmit}>
          {isEdit && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
              <Box sx={{ position: 'relative' }}>
                <Avatar src={avatarUrl || undefined} sx={{ width: 64, height: 64, bgcolor: 'primary.light' }}>
                  <PersonIcon />
                </Avatar>
                <IconButton
                  size="small"
                  onClick={() => photoInputRef.current?.click()}
                  disabled={photoUploading}
                  sx={{
                    position: 'absolute',
                    bottom: -4,
                    right: -4,
                    bgcolor: 'primary.main',
                    color: '#fff',
                    width: 26,
                    height: 26,
                    '&:hover': { bgcolor: 'primary.dark' },
                  }}
                >
                  <CameraIcon sx={{ fontSize: 15 }} />
                </IconButton>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={handlePhotoSelected}
                />
              </Box>
              <Box>
                <Typography variant="body2" fontWeight={600}>
                  Profile Photo
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {photoUploading ? 'Uploading…' : 'Click the camera icon to update just the photo'}
                </Typography>
              </Box>
            </Box>
          )}

          <Box sx={{ mb: 3 }}>
            <TextField
              label="Admission Number"
              name="learner_id"
              value={formik.values.learner_id}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              fullWidth
              required
              error={formik.touched.learner_id && !formik.values.learner_id}
              helperText={
                formik.touched.learner_id && !formik.values.learner_id
                  ? 'Admission number is required'
                  : ''
              }
            />
          </Box>

          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mb: 3 }}>
            <Box sx={{ flex: '1 1 45%' }}>
              <TextField
                label="Surname"
                name="last_name"
                value={formik.values.last_name}
                onChange={formik.handleChange}
                fullWidth
              />
            </Box>
            <Box sx={{ flex: '1 1 45%' }}>
              <TextField
                label="First Name"
                name="first_name"
                value={formik.values.first_name}
                onChange={formik.handleChange}
                fullWidth
              />
            </Box>
          </Box>

          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mb: 3 }}>
            <Box sx={{ flex: '1 1 45%' }}>
              <TextField
                label="Other Name"
                name="middle_name"
                value={formik.values.middle_name}
                onChange={formik.handleChange}
                fullWidth
              />
            </Box>
            <Box sx={{ flex: '1 1 45%' }}>
              <FormControl fullWidth>
                <InputLabel>Gender</InputLabel>
                <Select
                  name="gender"
                  value={formik.values.gender}
                  onChange={formik.handleChange}
                  label="Gender"
                >
                  <MenuItem value="male">Male</MenuItem>
                  <MenuItem value="female">Female</MenuItem>
                </Select>
              </FormControl>
            </Box>
          </Box>

          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mb: 3 }}>
            <Box sx={{ flex: '1 1 45%' }}>
              <DatePicker
                label="Date of Birth"
                value={formik.values.date_of_birth}
                onChange={(val) => formik.setFieldValue('date_of_birth', val)}
                maxDate={dayjs().subtract(1, 'day')}
                slotProps={{ textField: { fullWidth: true } }}
              />
            </Box>

            <Box sx={{ flex: '1 1 45%' }}>
              {/* Class dropdown — only shown when programme_class_id is not pre-supplied */}
              {!programme_class_id && (
                <Box sx={{ mb: 3 }}>
                  <FormControl fullWidth>
                    <InputLabel>Class</InputLabel>
                    <Select
                      value={formik.values.programme_class_id}
                      onChange={handleClassChange}
                      label="Class"
                    >
                      <MenuItem value="">Select Class</MenuItem>
                      {allClasses.map((cls) => (
                        <MenuItem key={cls.id} value={cls.id}>
                          {cls.label}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Box>
              )}
            </Box>
          </Box>

          <FormControl fullWidth>
            <InputLabel>Arm</InputLabel>
            <Select
              name="class_arm_id"
              value={formik.values.class_arm_id}
              onChange={formik.handleChange}
              label="Arm"
              disabled={!formik.values.programme_class_id}
            >
              <MenuItem value="">Select Arm</MenuItem>
              {classArms.map((arm) => (
                <MenuItem key={arm.id} value={arm.id}>
                  {arm.display_name || arm.class_arm_names || `Arm ${arm.id}`}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {!isEdit && (
            <FormControl fullWidth sx={{ mt: 3 }}>
              <InputLabel>Payment Category</InputLabel>
              <Select
                name="bursary_payment_category_id"
                value={formik.values.bursary_payment_category_id}
                onChange={formik.handleChange}
                label="Payment Category"
              >
                <MenuItem value="">Select Payment Category</MenuItem>
                {paymentCategories.map((cat) => (
                  <MenuItem key={cat.id} value={cat.id}>
                    {cat.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          )}

          {showLinkParents && (
            <>
              <Box sx={{ bgcolor: 'action.hover', p: 2, borderRadius: 2, mt: 3, mb: 2 }}>
                <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 1.5 }}>
                  Link Ward to Parents{' '}
                  <Typography component="span" variant="caption" color="text.secondary">
                    (optional)
                  </Typography>
                </Typography>

                <Box
                  sx={{
                    display: 'flex',
                    gap: 1,
                    mb: 1.5,
                    p: 1.5,
                    bgcolor: 'grey.50',
                    borderRadius: 2,
                    alignItems: 'center',
                  }}
                >
                  <TextField
                    size="small"
                    placeholder="Search by parent name, ID or phone"
                    value={parentSearch}
                    onChange={(e) => setParentSearch(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleParentSearch()}
                    sx={{ flex: 1 }}
                    slotProps={{
                      input: {
                        startAdornment: (
                          <InputAdornment position="start">
                            <SearchIcon fontSize="small" />
                          </InputAdornment>
                        ),
                      },
                    }}
                  />
                  <Button
                    variant="contained"
                    size="small"
                    onClick={handleParentSearch}
                    disabled={parentSearching}
                    sx={{ whiteSpace: 'nowrap', minWidth: 80 }}
                  >
                    {parentSearching ? <CircularProgress size={18} color="inherit" /> : 'Search'}
                  </Button>
                </Box>
              </Box>

              {parentResults.length > 0 && (
                <Box sx={{ mb: 1.5 }}>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ mb: 0.5, display: 'block' }}
                  >
                    {parentResults.length} result{parentResults.length !== 1 ? 's' : ''} — click to
                    link
                  </Typography>
                  <Box
                    sx={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 0.5,
                      maxHeight: LIST_HEIGHT,
                      overflowY: 'auto',
                      pr: 0.5,
                    }}
                  >
                    {parentResults.map((parent) => {
                      const alreadyLinked = linkedParents.some((p) => p.user_id === parent.user_id);
                      return (
                        <Box key={parent.user_id} sx={{ position: 'relative' }}>
                          <ParentRow
                            parent={parent}
                            onClick={!alreadyLinked ? () => handleAddParent(parent) : undefined}
                            showRemove={false}
                          />
                          {alreadyLinked && (
                            <Chip
                              label="linked"
                              color="success"
                              size="small"
                              sx={{
                                position: 'absolute',
                                right: 12,
                                top: '50%',
                                transform: 'translateY(-50%)',
                              }}
                            />
                          )}
                        </Box>
                      );
                    })}
                  </Box>
                  <Divider sx={{ mt: 1.5, mb: 1 }} />
                </Box>
              )}

              <Typography variant="subtitle2" sx={{ mb: 0.75 }}>
                Linked Parents {linkedParents.length > 0 && `(${linkedParents.length})`}
              </Typography>
              {linkedParents.length === 0 ? (
                <Alert
                  severity="info"
                  sx={{
                    justifyContent: 'center',
                    textAlign: 'center',
                    '& .MuiAlert-icon': { mr: 1.5 },
                  }}
                >
                  No parents linked yet. Search and click a parent to link them.
                </Alert>
              ) : (
                <Box
                  sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 0.75,
                    maxHeight: LIST_HEIGHT,
                    overflowY: 'auto',
                    pr: 0.5,
                  }}
                >
                  {linkedParents.map((parent) => (
                    <ParentRow
                      key={parent.user_id}
                      parent={parent}
                      showRemove
                      onRemove={handleRemoveParent}
                    />
                  ))}
                </Box>
              )}
            </>
          )}

          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2, mt: 3 }}>
            <Button variant="contained" size="small" onClick={onClose} disabled={isLoading}>
              Cancel
            </Button>
            <Button size="small" type="submit" disabled={isLoading || !isValid}>
              {isLoading ? 'Saving...' : isEdit ? 'Save Changes' : 'Save'}
            </Button>
          </Box>
        </Box>
      </LocalizationProvider>
    </ReusableModal>
  );
};

AddLearnerModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  programme_class_id: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  className: PropTypes.string,
  onSave: PropTypes.func.isRequired,
  isLoading: PropTypes.bool,
  showLinkParents: PropTypes.bool,
  isEdit: PropTypes.bool,
  initialValues: PropTypes.object,
};

export default AddLearnerModal;
