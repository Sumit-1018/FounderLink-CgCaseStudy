import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../api/apiClient';

export const fetchStartups        = createAsyncThunk('startups/fetchAll',       async (_, { rejectWithValue }) => { try { return await api.getAllStartups(); } catch(e) { return rejectWithValue(e.message); } });
export const fetchStartupById     = createAsyncThunk('startups/fetchById',      async (id, { rejectWithValue }) => { try { return await api.getStartupById(id); } catch(e) { return rejectWithValue(e.message); } });
export const fetchStartupsByFounder = createAsyncThunk('startups/fetchByFounder', async (email, { rejectWithValue }) => { try { return await api.getStartupsByFounder(email); } catch(e) { return rejectWithValue(e.message); } });
export const createStartup        = createAsyncThunk('startups/create',         async (body, { rejectWithValue }) => { try { return await api.createStartup(body); } catch(e) { return rejectWithValue(e.message); } });
export const updateStartup        = createAsyncThunk('startups/update',         async ({ id, body }, { rejectWithValue }) => { try { return await api.updateStartup(id, body); } catch(e) { return rejectWithValue(e.message); } });
export const deleteStartup        = createAsyncThunk('startups/delete',         async (id, { rejectWithValue }) => { try { await api.deleteStartup(id); return id; } catch(e) { return rejectWithValue(e.message); } });

const startupSlice = createSlice({
  name: 'startups',
  initialState: { list: [], selected: null, status: 'idle', error: null },
  reducers: { clearSelected(state) { state.selected = null; } },
  extraReducers: (b) => {
    b
      .addCase(fetchStartups.pending,   (s) => { s.status='loading'; s.error=null; })
      .addCase(fetchStartups.fulfilled, (s,a) => { s.status='succeeded'; s.list=a.payload; })
      .addCase(fetchStartups.rejected,  (s,a) => { s.status='failed'; s.error=a.payload; })

      .addCase(fetchStartupsByFounder.pending,   (s) => { s.status='loading'; s.error=null; })
      .addCase(fetchStartupsByFounder.fulfilled, (s,a) => { s.status='succeeded'; s.list=a.payload; })
      .addCase(fetchStartupsByFounder.rejected,  (s,a) => { s.status='failed'; s.error=a.payload; })

      .addCase(fetchStartupById.pending,   (s) => { s.status='loading'; })
      .addCase(fetchStartupById.fulfilled, (s,a) => { s.status='succeeded'; s.selected=a.payload; })
      .addCase(fetchStartupById.rejected,  (s,a) => { s.status='failed'; s.error=a.payload; })

      .addCase(createStartup.fulfilled, (s,a) => { s.list.unshift(a.payload); })
      .addCase(updateStartup.fulfilled, (s,a) => { const i=s.list.findIndex(x=>x.id===a.payload.id); if(i>=0) s.list[i]=a.payload; if(s.selected?.id===a.payload.id) s.selected=a.payload; })
      .addCase(deleteStartup.fulfilled, (s,a) => { s.list=s.list.filter(x=>x.id!==a.payload); });
  },
});

export const { clearSelected } = startupSlice.actions;
export const selectStartups     = (s) => s.startups.list;
export const selectSelectedStartup = (s) => s.startups.selected;
export const selectStartupStatus   = (s) => s.startups.status;
export const selectStartupError    = (s) => s.startups.error;
export default startupSlice.reducer;
