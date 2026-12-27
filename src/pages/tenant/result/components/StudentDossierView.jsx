import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Box, Typography, Paper, Button, CircularProgress, Snackbar, Alert } from '@mui/material';
import { IconPrinter, IconClipboardCheck } from '@tabler/icons-react';
import { useResultTemplate } from '@/context/ResultTemplateContext';
import { getResultTemplate } from './templates';
import resultDossierApi from '@/api/tenant/result-dossier/resultDossierApi';
import resultSetupApi from '@/api/tenant/result-setup/resultSetupApi';
import { buildReportProp, gradeScaleFor } from './reportCardUtils';
import { decodeLinkParams } from '@/utils/scoreLinks';

// Standalone, routed single-student result view — what the Learner Profile's
// "View Result" / "View Full Result" links open: just that one student's own
// report for that specific term's registration, not the whole class dossier.
const StudentDossierView = () => {
  const [searchParams] = useSearchParams();
  const { student_registration_id: studentRegistrationId } = decodeLinkParams(
    searchParams.get('t'),
  );
  const { getTemplateIndexForSample } = useResultTemplate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [report, setReport] = useState(null);
  const [resumptionDates, setResumptionDates] = useState(null);
  const [printing, setPrinting] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  const showSnackbar = (message, severity = 'success') => setSnackbar({ open: true, message, severity });

  useEffect(() => {
    if (!studentRegistrationId) {
      setError('Missing student — open this page from the learner profile or student dossier list.');
      setLoading(false);
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        const res = await resultDossierApi.getStudentReport({ student_registration_id: studentRegistrationId });
        const body = res?.data;
        if (!body?.status) throw new Error(body?.message || 'Failed to fetch report');
        if (cancelled) return;

        setReport(body.data);

        resultSetupApi
          .getResumptionClosingDate(body.data?.session_term?.id)
          .then((r) => setResumptionDates(r?.data?.data || null))
          .catch(() => setResumptionDates(null));
      } catch (err) {
        if (!cancelled) {
          console.error('Failed to load student dossier:', err);
          setError(err?.message || 'Failed to load student result');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, [studentRegistrationId]);

  const handlePrint = async () => {
    setPrinting(true);
    try {
      const res = await resultDossierApi.printStudentReport({ student_registration_id: studentRegistrationId });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      window.open(url, '_blank', 'noopener,noreferrer');
      setTimeout(() => window.URL.revokeObjectURL(url), 60000);
    } catch (err) {
      console.error('Failed to generate result PDF:', err);
      showSnackbar('Failed to generate the result PDF', 'error');
    } finally {
      setPrinting(false);
    }
  };

  const student = report?.student;
  const sample = report?.result_template?.result_sample;
  const TemplateComponent = report ? getResultTemplate(getTemplateIndexForSample(sample)) : null;
  const className = [report?.class_arm?.class_name, report?.class_arm?.arm_name].filter(Boolean).join(' ');
  const studentName = student ? `${student.lname || ''} ${student.fname || ''}`.trim() : '';

  return (
    <Paper elevation={0} sx={{ borderRadius: '14px', border: '1px solid', borderColor: 'divider', width: '100%', overflow: 'hidden' }}>
      <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
        <Typography variant="h6" fontWeight={600}>
          Student Result{studentName ? ` — ${studentName}` : ''}
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {loading && <CircularProgress size={18} />}
          {report && (
            <Button
              variant="contained"
              size="small"
              startIcon={<IconPrinter size={16} />}
              onClick={handlePrint}
              disabled={printing}
            >
              {printing ? 'Preparing PDF...' : 'Print Result'}
            </Button>
          )}
        </Box>
      </Box>

      <Box sx={{ p: { xs: 1, sm: 2, md: 3 }, overflow: 'auto', width: '100%', maxWidth: '100%' }}>
        {error ? (
          <Box sx={{ p: 5, textAlign: 'center' }}>
            <Typography variant="h6" color="error" fontWeight={600}>{error}</Typography>
          </Box>
        ) : loading ? (
          <Box sx={{ p: 5, textAlign: 'center' }}>
            <CircularProgress size={28} />
            <Typography variant="body2" color="text.secondary" mt={1}>Loading result…</Typography>
          </Box>
        ) : report && TemplateComponent ? (
          <TemplateComponent
            student={{ ...student, user_id: student?.admission_no || student?.user_id, class_name: className }}
            report={buildReportProp(report)}
            sessionTerm={{
              label: `${report.session_term?.session_name || ''} - ${report.session_term?.term_name || ''}`,
              term_id: report.session_term?.term_id ?? null,
              closing_date: resumptionDates?.closing_date || report.session_term?.end_date || '',
              resumption_date: resumptionDates?.resumption_date || '',
              boarding_resumption_date: resumptionDates?.boarding_resumption_date || '',
            }}
            className={className}
            gradeScale={gradeScaleFor(report)}
          />
        ) : (
          <Box sx={{ p: 5, textAlign: 'center' }}>
            <IconClipboardCheck size={48} color="#94a3b8" style={{ marginBottom: 12 }} />
            <Typography variant="h6" color="text.secondary" fontWeight={600}>No result available</Typography>
            <Typography variant="body2" color="text.secondary" mt={1}>
              This student has no result to display for this term.
            </Typography>
          </Box>
        )}
      </Box>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert severity={snackbar.severity} variant="filled" sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Paper>
  );
};

export default StudentDossierView;
