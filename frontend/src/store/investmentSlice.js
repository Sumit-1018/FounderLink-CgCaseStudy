import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../api/apiClient';

export const fetchInvestments         = createAsyncThunk('investments/fetchAll',       async (_, { rejectWithValue }) => { try { return await api.getAllInvestments(); } catch(e) { return rejectWithValue(e.message); } });
export const fetchInvestmentsByEmail  = createAsyncThunk('investments/fetchByEmail',   async (email, { rejectWithValue }) => { try { return await api.getInvestmentsByEmail(email); } catch(e) { return rejectWithValue(e.message); } });
export const fetchInvestmentsByFounder= createAsyncThunk('investments/fetchByFounder', async (email, { rejectWithValue }) => { try { return await api.getInvestmentsByFounder(email); } catch(e) { return rejectWithValue(e.message); } });
export const createInvestment         = createAsyncThunk('investments/create',         async (body, { rejectWithValue }) => { try { return await api.createInvestment(body); } catch(e) { return rejectWithValue(e.message); } });
export const approveInvestment        = createAsyncThunk('investments/approve',        async (id, { rejectWithValue }) => { try { return await api.approveInvestment(id); } catch(e) { return rejectWithValue(e.message); } });
export const rejectInvestment         = createAsyncThunk('investments/reject',         async (id, { rejectWithValue }) => { try { return await api.rejectInvestment(id); } catch(e) { return rejectWithValue(e.message); } });
export const deleteInvestment         = createAsyncThunk('investments/delete',         async (id, { rejectWithValue }) => { try { await api.deleteInvestment(id); return id; } catch(e) { return rejectWithValue(e.message); } });

const investmentSlice = createSlice({
  name: 'investments',
  initialState: { list: [], status: 'idle', error: null },
  reducers: {
    clearError(state) { state.error = null; },
  },
  extraReducers: (b) => {
    const updateOne = (s,a) => { const i=s.list.findIndex(x=>x.id===a.payload.id); if(i>=0) s.list[i]=a.payload; };
    b
      .addCase(fetchInvestments.pending,   (s) => { s.status='loading'; s.error=null; })
      .addCase(fetchInvestments.fulfilled, (s,a) => { s.status='succeeded'; s.list=a.payload; })
      .addCase(fetchInvestments.rejected,  (s,a) => { s.status='failed'; s.error=a.payload; })
      .addCase(fetchInvestmentsByEmail.pending,   (s) => { s.status='loading'; })
      .addCase(fetchInvestmentsByEmail.fulfilled, (s,a) => { s.status='succeeded'; s.list=a.payload; })
      .addCase(fetchInvestmentsByEmail.rejected,  (s,a) => { s.status='failed'; s.error=a.payload; })
      .addCase(fetchInvestmentsByFounder.pending,   (s) => { s.status='loading'; })
      .addCase(fetchInvestmentsByFounder.fulfilled, (s,a) => { s.status='succeeded'; s.list=a.payload; })
      .addCase(fetchInvestmentsByFounder.rejected,  (s,a) => { s.status='failed'; s.error=a.payload; })
      .addCase(createInvestment.fulfilled,  (s,a) => { s.list.unshift(a.payload); })
      .addCase(approveInvestment.fulfilled, updateOne)
      .addCase(rejectInvestment.fulfilled,  updateOne)
      .addCase(deleteInvestment.fulfilled,  (s,a) => { s.list=s.list.filter(x=>x.id!==a.payload); });
  },
});

export const { clearError: clearInvestmentError } = investmentSlice.actions;
export const selectInvestments      = (s) => s.investments.list;
export const selectInvestmentStatus = (s) => s.investments.status;
export const selectInvestmentError  = (s) => s.investments.error;
export default investmentSlice.reducer;
