import React, { useRef, useState } from 'react';
import {
  Box,
  Typography,
  Divider,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  LinearProgress,
  Alert,
  CircularProgress,
} from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';
import UploadIcon from '@mui/icons-material/CloudUpload';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import ReusableModal from '@/components/shared/ReusableModal';
import PropTypes from 'prop-types';
import timetableApi from '@/api/tenant/timetable/timetableApi';

/**
 * Bulk Excel download/upload for Generate Timetable — one workbook with one
 * sheet per arm in the chosen class, mirroring the Staff Manager's
 * Download/Upload template pattern. Uploading REPLACES the affected arms'
 * existing slots for the active term (the sheet is the new source of truth
 * for whatever it covers), which is stated here so it isn't a surprise.
 */
const TimetableExcelModal = ({ open, onClose, classes, defaultClassId, onUploaded }) => {
  const [classId, setClassId] = useState(defaultClassId || '');
  const [downloading, setDownloading] = useState(false);
  const [downloadResult, setDownloadResult] = useState(null);

  const fileInputRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);

  React.useEffect(() => {
    if (open) {
      setClassId(defaultClassId || '');
      setDownloadResult(null);
      setSelectedFile(null);
      setUploadResult(null);
    }
  }, [open, defaultClassId]);

  const handleDownload = async () => {
    if (!classId) return;
    setDownloading(true);
    setDownloadResult(null);
    try {
      const res = await timetableApi.downloadExcelTemplate(classId);
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'timetable_template.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      setDownloadResult({ severity: 'success', message: 'Template downloaded. Fill it in, then upload it below.' });
    } catch (err) {
      setDownloadResult({
        severity: 'error',
        message: err.response?.data?.message || 'Failed to download the template.',
      });
    } finally {
      setDownloading(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setUploadResult(null);
    }
    e.target.value = '';
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    setUploading(true);
    setUploadResult(null);
    try {
      const res = await timetableApi.uploadExcelTemplate(selectedFile);
      const data = res.data?.data;
      let message = res.data?.message || 'Upload complete.';
      if (data?.issues?.length) {
        message += ` First issue: ${data.issues[0]}`;
      }
      setUploadResult({ severity: 'success', message });
      setSelectedFile(null);
      onUploaded?.();
    } catch (err) {
      setUploadResult({
        severity: 'error',
        message: err.response?.data?.message || 'Upload failed. Please try again.',
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <ReusableModal open={open} onClose={onClose} title="Bulk Timetable via Excel" size="small">
      <Box>
        <Typography sx={{ fontWeight: 700, fontSize: 14, mb: 1 }}>1. Download a template</Typography>
        <FormControl fullWidth size="small" sx={{ mb: 1.5 }}>
          <InputLabel>Class</InputLabel>
          <Select label="Class" value={classId} onChange={(e) => setClassId(e.target.value)}>
            {(classes || []).map((c) => (
              <MenuItem key={c.id} value={c.id}>
                {c.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <Button
          fullWidth
          variant="outlined"
          size="small"
          startIcon={downloading ? <CircularProgress size={14} /> : <DownloadIcon fontSize="small" />}
          onClick={handleDownload}
          disabled={!classId || downloading}
        >
          {downloading ? 'Downloading…' : 'Download Template'}
        </Button>
        {downloadResult && (
          <Alert severity={downloadResult.severity} sx={{ mt: 1.5 }}>
            {downloadResult.message}
          </Alert>
        )}

        <Divider sx={{ my: 2.5 }} />

        <Typography sx={{ fontWeight: 700, fontSize: 14, mb: 1 }}>2. Upload the filled template</Typography>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
          Uploading replaces each arm sheet's existing timetable for this term — a blank cell means
          no subject for that period, not "leave it as it was."
        </Typography>

        <Box
          onClick={() => fileInputRef.current?.click()}
          sx={{
            border: '2px dashed',
            borderColor: selectedFile ? 'primary.main' : 'divider',
            borderRadius: 2,
            p: 2,
            textAlign: 'center',
            cursor: 'pointer',
            bgcolor: selectedFile ? 'primary.light' : 'background.default',
            '&:hover': { borderColor: 'primary.main', bgcolor: 'primary.light' },
          }}
        >
          <InsertDriveFileIcon sx={{ opacity: 0.6 }} />
          <Typography variant="body2" sx={{ mt: 0.5 }}>
            {selectedFile ? selectedFile.name : 'Click to select the completed .xlsx file'}
          </Typography>
        </Box>
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls"
          style={{ display: 'none' }}
          onChange={handleFileChange}
        />

        {uploading && <LinearProgress sx={{ mt: 1.5 }} />}
        {uploadResult && (
          <Alert severity={uploadResult.severity} sx={{ mt: 1.5 }}>
            {uploadResult.message}
          </Alert>
        )}

        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 2 }}>
          <Button size="small" color="inherit" variant="contained" onClick={onClose}>
            Close
          </Button>
          <Button
            size="small"
            variant="contained"
            startIcon={<UploadIcon fontSize="small" />}
            onClick={handleUpload}
            disabled={!selectedFile || uploading}
          >
            Upload
          </Button>
        </Box>
      </Box>
    </ReusableModal>
  );
};

TimetableExcelModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  classes: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]), label: PropTypes.string })),
  defaultClassId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  onUploaded: PropTypes.func,
};

export default TimetableExcelModal;
