import React from 'react';
import {
  Avatar,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  List,
  ListItemButton,
  ListItemAvatar,
  ListItemText,
  Typography,
} from '@mui/material';
import { IconX } from '@tabler/icons-react';

// Shown when a Search Student query matches more than one learner — per the
// CEO's spec: "if search return more than 1 items, make it load in pop up.
// once a choice is selected, return to the page to display."
const StudentPickerModal = ({ open, onClose, results, onSelect }) => (
  <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
    <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 15, fontWeight: 700 }}>
      Select a student
      <IconButton size="small" onClick={onClose}>
        <IconX size={16} />
      </IconButton>
    </DialogTitle>
    <DialogContent dividers sx={{ p: 0 }}>
      <List disablePadding>
        {results.map((student) => (
          <ListItemButton key={student.user_id} onClick={() => onSelect(student)} sx={{ py: 1.25, px: 2 }}>
            <ListItemAvatar>
              <Avatar sx={{ width: 36, height: 36, bgcolor: '#F3E8FF', color: '#9333EA', fontWeight: 700, fontSize: 14 }}>
                {(student.name || '?').charAt(0)}
              </Avatar>
            </ListItemAvatar>
            <ListItemText
              primary={<Typography sx={{ fontSize: 13.5, fontWeight: 700 }}>{student.name}</Typography>}
              secondary={
                <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>
                  {[student.admission_no, student.class_name].filter(Boolean).join(' | ')}
                </Typography>
              }
            />
          </ListItemButton>
        ))}
      </List>
    </DialogContent>
  </Dialog>
);

export default StudentPickerModal;
