import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../api/apiClient';

export const fetchNotifications  = createAsyncThunk('notifications/fetchAll',   async (email, { rejectWithValue }) => { try { return await api.getNotificationsByEmail(email); } catch(e) { return rejectWithValue(e.message); } });
export const markAsRead          = createAsyncThunk('notifications/markRead',    async (id, { rejectWithValue }) => { try { return await api.markAsRead(id); } catch(e) { return rejectWithValue(e.message); } });
export const deleteNotification  = createAsyncThunk('notifications/delete',      async (id, { rejectWithValue }) => { try { await api.deleteNotification(id); return id; } catch(e) { return rejectWithValue(e.message); } });

const notificationSlice = createSlice({
  name: 'notifications',
  initialState: { items: [], status: 'idle', error: null },
  reducers: {},
  extraReducers: (b) => {
    b
      .addCase(fetchNotifications.pending,   (s) => { s.status='loading'; s.error=null; })
      .addCase(fetchNotifications.fulfilled, (s,a) => { s.status='succeeded'; s.items=a.payload; })
      .addCase(fetchNotifications.rejected,  (s,a) => { s.status='failed'; s.error=a.payload; })
      .addCase(markAsRead.fulfilled,         (s,a) => { const i=s.items.findIndex(x=>x.id===a.payload.id); if(i>=0) s.items[i]=a.payload; })
      .addCase(deleteNotification.fulfilled, (s,a) => { s.items=s.items.filter(x=>x.id!==a.payload); });
  },
});

export const selectNotifications  = (s) => s.notifications.items;
export const selectUnreadCount    = (s) => s.notifications.items.filter(n => !n.read).length;
export const selectNotifStatus    = (s) => s.notifications.status;
export default notificationSlice.reducer;
