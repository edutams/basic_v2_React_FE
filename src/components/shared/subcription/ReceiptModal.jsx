import React, { useState, useEffect } from 'react';
import { Box, Typography, Button, CircularProgress } from '@mui/material';
import { Print as PrintIcon, Download as DownloadIcon } from '@mui/icons-material';
import ReusableModal from 'src/components/shared/ReusableModal';
import PropTypes from 'prop-types';
import useNotification from '@/hooks/useNotification';
import subscriptionApi from '@/api/tenant/subscription/subscriptionApi';

/**
 * The actual receipt is generated server-side (Dompdf, real tenant/
 * transaction data, full school heading and subscription details — see
 * SubscriptionController::exportReceiptPdf()). This modal fetches that PDF
 * once and previews it directly (an <iframe> over the fetched blob), so
 * what's shown here is the exact document that gets printed/downloaded —
 * not a separate summary that could drift from it.
 */
const ReceiptModal = ({ open, onClose, transaction }) => {
  const notify = useNotification();
  const [previewUrl, setPreviewUrl] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [downloadLoading, setDownloadLoading] = useState(false);

  const transId = transaction?.transaction_id;
  const isApproved = transaction?.status === 'approved';

  useEffect(() => {
    if (!open || !isApproved || !transId) {
      return undefined;
    }

    let cancelled = false;
    setPreviewLoading(true);
    setPreviewUrl(null);

    subscriptionApi
      .getReceiptPreviewUrl(transId)
      .then((url) => {
        if (!cancelled) {
          setPreviewUrl(url);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          notify.error(err.response?.data?.message || 'Failed to load receipt preview');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setPreviewLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isApproved, transId]);

  useEffect(() => {
    // Revoke the previous blob URL whenever we get a new one (or on unmount)
    // so a long session doesn't leak memory across repeated opens.
    return () => {
      if (previewUrl) {
        window.URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handlePrint = () => {
    if (!previewUrl) return;
    window.open(previewUrl, '_blank');
  };

  const handleDownload = async () => {
    setDownloadLoading(true);
    try {
      await subscriptionApi.downloadReceiptPdf(transId);
    } catch (err) {
      notify.error(err.response?.data?.message || 'Failed to download receipt');
    } finally {
      setDownloadLoading(false);
    }
  };

  if (!transaction) return null;

  return (
    <ReusableModal open={open} onClose={onClose} title="Payment Receipt" size="large">
      <Box sx={{ p: 2 }}>
        {!isApproved ? (
          <Typography color="text.secondary">
            A receipt is only available once a transaction is approved — this one is currently
            "{transaction.status}".
          </Typography>
        ) : (
          <>
            <Box
              sx={{
                height: 520,
                mb: 2,
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                bgcolor: 'grey.50',
                overflow: 'hidden',
              }}
            >
              {previewLoading ? (
                <CircularProgress size={28} />
              ) : previewUrl ? (
                <Box
                  component="iframe"
                  src={previewUrl}
                  title="Receipt preview"
                  sx={{ width: '100%', height: '100%', border: 'none' }}
                />
              ) : (
                <Typography variant="body2" color="text.secondary">
                  Receipt preview unavailable.
                </Typography>
              )}
            </Box>

            <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1.5 }}>
              <Button
                variant="outlined"
                size="small"
                startIcon={downloadLoading ? <CircularProgress size={14} color="inherit" /> : <DownloadIcon />}
                onClick={handleDownload}
                disabled={downloadLoading}
                sx={{ borderRadius: '8px' }}
              >
                {downloadLoading ? 'Downloading...' : 'Download'}
              </Button>
              <Button
                variant="contained"
                size="small"
                startIcon={<PrintIcon />}
                onClick={handlePrint}
                disabled={!previewUrl}
                sx={{ borderRadius: '8px', bgcolor: '#1a237e' }}
              >
                Print Receipt
              </Button>
            </Box>
          </>
        )}
      </Box>
    </ReusableModal>
  );
};

ReceiptModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  transaction: PropTypes.object,
};

export default ReceiptModal;
