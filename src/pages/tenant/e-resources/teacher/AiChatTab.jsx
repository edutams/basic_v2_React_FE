import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Avatar,
  Box,
  CircularProgress,
  IconButton,
  Stack,
  TextField,
  Typography,
  useTheme,
} from '@mui/material';
import { IconMessageChatbot, IconRobotFace, IconSend } from '@tabler/icons-react';
import useNotification from '@/hooks/useNotification';
import useAuth from '@/hooks/useAuth';
import { tenantLessonNoteApi } from '@/api/tenant/e-resources/lessonNoteApi';
import { aiErrorMessage, apiErrorMessage, avatarScheme, initialsOf, parseChatMessage, relativeTime } from './lessonNoteShared';

/**
 * "Ask AI" tab — a free-text question/answer transcript proxied to the curri
 * service's /tip endpoint, scoped to the same subtopic as the other tabs.
 * Visually mirrors ForumThread (lessonNoteShared.jsx) but talks to its own,
 * much simpler backend: no delete/reply, no polling — it only changes when
 * this teacher asks something.
 */
const AiChatTab = ({ context }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const notify = useNotification();
  const { user } = useAuth();
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const listRef = useRef(null);

  const schemeOfWorkId = context?.schemeOfWorkId ?? '';
  const staffSubjectId = context?.staffSubjectId ?? '';
  const subTopicsId = context?.subTopicsId ?? '';
  const contextMissing = !schemeOfWorkId || !staffSubjectId;

  const loadHistory = useCallback(async () => {
    if (contextMissing) return;
    setLoading(true);
    try {
      const res = await tenantLessonNoteApi.getLessonChatHistory(schemeOfWorkId, {
        staff_subject_id: staffSubjectId,
        ...(subTopicsId ? { sub_topics_id: Number(subTopicsId) } : {}),
      });
      setChats(Array.isArray(res?.chats) ? res.chats : []);
      setError('');
    } catch (err) {
      setError(apiErrorMessage(err, 'Unable to load the AI chat history.'));
    } finally {
      setLoading(false);
    }
  }, [contextMissing, schemeOfWorkId, staffSubjectId, subTopicsId]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [chats]);

  const handleAsk = async () => {
    const value = question.trim();
    if (!value || contextMissing) return;
    setAsking(true);
    try {
      await tenantLessonNoteApi.askLessonChatAi(schemeOfWorkId, user?.id, {
        question: value,
        staff_subject_id: staffSubjectId,
        ...(subTopicsId ? { sub_topics_id: Number(subTopicsId) } : {}),
      });
      setQuestion('');
      await loadHistory();
    } catch (err) {
      notify.error(aiErrorMessage(err));
    } finally {
      setAsking(false);
    }
  };

  if (contextMissing) {
    return (
      <Alert severity="error" sx={{ borderRadius: 2 }}>
        Missing lesson context. Close this tab, open the subject again from the Teaching Resources list.
      </Alert>
    );
  }

  return (
    <Box sx={{ maxWidth: 760 }}>
      <Stack direction="row" spacing={1} alignItems="center" mb={1.25}>
        <Box
          sx={{
            width: 28,
            height: 28,
            borderRadius: '8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            bgcolor: 'rgba(139,92,246,0.12)',
            color: '#8B5CF6',
          }}
        >
          <IconMessageChatbot size={15} />
        </Box>
        <Box>
          <Typography variant="subtitle2" fontWeight={800} lineHeight={1.2}>
            Ask AI
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ fontSize: 10.5 }}>
            Quick teaching tips for this subtopic — not saved to the lesson content.
          </Typography>
        </Box>
      </Stack>

      {error && (
        <Alert severity="warning" sx={{ mb: 1, borderRadius: '8px' }}>
          {error}
        </Alert>
      )}

      <Box
        ref={listRef}
        sx={{
          maxHeight: 480,
          minHeight: 220,
          overflowY: 'auto',
          bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#F8FAFC',
          border: '1px solid',
          borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#EEF2F6',
          borderRadius: '10px',
          p: 1.25,
        }}
      >
        {loading && chats.length === 0 && (
          <Stack alignItems="center" sx={{ py: 3.5 }}>
            <CircularProgress size={22} />
          </Stack>
        )}

        {!loading && chats.length === 0 && (
          <Stack alignItems="center" spacing={0.75} sx={{ py: 3.5 }}>
            <Box
              sx={{
                width: 40,
                height: 40,
                borderRadius: '50%',
                bgcolor: '#E2E8F0',
                color: '#94A3B8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <IconMessageChatbot size={20} />
            </Box>
            <Typography variant="body2" fontWeight={600} color="text.secondary" textAlign="center">
              Ask the AI anything about this subtopic
            </Typography>
            <Typography variant="caption" color="text.disabled" textAlign="center" sx={{ maxWidth: 260 }}>
              e.g. "How do I keep students engaged with this topic?" or "Give me a quick classroom activity idea."
            </Typography>
          </Stack>
        )}

        <Stack spacing={1.25}>
          {chats.map((message) => {
            const parsed = parseChatMessage(message.message);
            const isAi = Number(message.sender_id) === 0;
            const mine = !isAi && user?.id != null && String(message.sender_id) === String(user.id);
            const senderName = isAi
              ? 'AI Assistant'
              : message.user
                ? `${message.user.fname ?? ''} ${message.user.lname ?? ''}`.trim() || 'You'
                : 'You';
            const scheme = avatarScheme(message.sender_id);

            return (
              <Stack
                key={message.id}
                direction="row"
                spacing={1}
                alignItems="flex-start"
                sx={{ flexDirection: mine ? 'row-reverse' : 'row' }}
              >
                <Avatar
                  sx={{
                    width: 28,
                    height: 28,
                    fontSize: 11,
                    fontWeight: 700,
                    bgcolor: mine ? '#2563EB' : isAi ? 'rgba(139,92,246,0.15)' : scheme.bg,
                    color: mine ? '#fff' : isAi ? '#8B5CF6' : scheme.color,
                    flexShrink: 0,
                  }}
                >
                  {isAi ? <IconRobotFace size={15} /> : initialsOf(senderName)}
                </Avatar>

                <Box sx={{ maxWidth: '78%', minWidth: 0 }}>
                  <Stack
                    direction="row"
                    spacing={0.75}
                    alignItems="center"
                    justifyContent={mine ? 'flex-end' : 'flex-start'}
                    sx={{ mb: 0.25 }}
                  >
                    <Typography sx={{ fontSize: 10.5, fontWeight: 700 }} color="text.secondary">
                      {mine ? 'You' : senderName}
                    </Typography>
                    <Typography sx={{ fontSize: 10 }} color="text.disabled">
                      {relativeTime(message.created_at)}
                    </Typography>
                  </Stack>

                  {(parsed.text || parsed.media) && (
                    <Box
                      sx={{
                        px: 1.25,
                        py: 0.75,
                        borderRadius: mine ? '12px 12px 2px 12px' : '12px 12px 12px 2px',
                        bgcolor: mine ? '#2563EB' : isAi ? (isDark ? 'rgba(139,92,246,0.08)' : '#FAF5FF') : isDark ? 'rgba(255,255,255,0.06)' : '#ffffff',
                        color: mine ? '#ffffff' : 'text.primary',
                        border: mine ? 'none' : '1px solid',
                        borderColor: isAi ? 'rgba(139,92,246,0.2)' : isDark ? 'rgba(255,255,255,0.12)' : '#E5E7EB',
                        boxShadow: mine ? 'none' : '0 1px 2px rgba(0,0,0,0.03)',
                        wordBreak: 'break-word',
                      }}
                    >
                      <Typography sx={{ fontSize: 12.5, lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
                        {parsed.text || parsed.media}
                      </Typography>
                    </Box>
                  )}
                </Box>
              </Stack>
            );
          })}
        </Stack>
      </Box>

      <Stack direction="row" spacing={1} mt={1.25} alignItems="center">
        <TextField
          size="small"
          fullWidth
          placeholder="Ask the AI about this subtopic..."
          value={question}
          disabled={asking}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleAsk();
            }
          }}
          sx={{ '& .MuiOutlinedInput-root': { borderRadius: '999px', bgcolor: 'background.paper', fontSize: 12.5 } }}
        />
        <IconButton
          onClick={handleAsk}
          disabled={asking || !question.trim()}
          sx={{
            width: 38,
            height: 38,
            flexShrink: 0,
            bgcolor: '#8B5CF6',
            color: '#fff',
            '&:hover': { bgcolor: '#7C3AED' },
            '&.Mui-disabled': { bgcolor: '#E2E8F0', color: '#94A3B8' },
          }}
          aria-label="Ask AI"
        >
          {asking ? <CircularProgress size={16} color="inherit" /> : <IconSend size={16} />}
        </IconButton>
      </Stack>
    </Box>
  );
};

export default AiChatTab;
