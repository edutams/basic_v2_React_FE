import { useState, useEffect, useMemo, useRef } from 'react';
import { Stack, Alert, Button, Autocomplete, TextField, Skeleton } from '@mui/material';
import PropTypes from 'prop-types';
import ReusableModal from '@/components/shared/ReusableModal';
import agentApi from '@/api/landlord/organizations/agent';

const ReassignOrganizationDialog = ({ open, onClose, school, onSubmit }) => {
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState('');
  const debounceRef = useRef(null);

  useEffect(() => {
    if (open) {
      setOptions([]);
      setInputValue('');
      setSelected(null);
      setError('');
      loadOrganizations('');
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => loadOrganizations(inputValue), 350);
    return () => clearTimeout(debounceRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inputValue, open]);

  const loadOrganizations = async (search) => {
    setLoading(true);
    try {
      const res = await agentApi.getAll({ search, per_page: 20 });
      setOptions(res?.data?.data || []);
    } catch {
      setError('Failed to load organizations');
    } finally {
      setLoading(false);
    }
  };

  const currentOrgId = useMemo(
    () => school?.organization?.id || school?.organization_id || school?.agent?.id,
    [school],
  );

  const handleContinue = () => {
    if (!selected) {
      setError('Please select an organization');
      return;
    }
    onSubmit(school, selected);
  };

  return (
    <ReusableModal
      open={open}
      onClose={onClose}
      title="Change Agent/Organization"
      size="small"
      showCloseButton
      showDivider
    >
      <Stack spacing={3}>
        {error && <Alert severity="error">{error}</Alert>}

        <Alert severity="info" sx={{ fontSize: 12 }}>
          Move <strong>{school?.tenant_name}</strong> to a different agent/organization. Everything
          attached to this school going forward (commission, reporting, ownership) will belong to
          the new organization.
        </Alert>

        <Autocomplete
          options={options.filter((o) => o.id !== currentOrgId)}
          getOptionLabel={(o) => o.organization_name || o.org_name || ''}
          isOptionEqualToValue={(a, b) => a.id === b.id}
          loading={loading}
          value={selected}
          onChange={(_, value) => setSelected(value)}
          inputValue={inputValue}
          onInputChange={(_, value) => setInputValue(value)}
          renderInput={(params) => (
            <TextField
              {...params}
              label="New Agent/Organization"
              placeholder="Search organizations…"
              InputProps={{
                ...params.InputProps,
                endAdornment: (
                  <>
                    {loading ? <Skeleton variant="circular" width={16} height={16} /> : null}
                    {params.InputProps.endAdornment}
                  </>
                ),
              }}
            />
          )}
        />

        <Stack direction="row" spacing={2} justifyContent="flex-end">
          <Button variant="contained" size="small" onClick={onClose}>
            Cancel
          </Button>
          <Button size="small" onClick={handleContinue} sx={{ fontWeight: 600 }}>
            Continue
          </Button>
        </Stack>
      </Stack>
    </ReusableModal>
  );
};

ReassignOrganizationDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  school: PropTypes.object,
  onSubmit: PropTypes.func.isRequired,
};

export default ReassignOrganizationDialog;
