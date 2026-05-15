import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../api/apiClient';

export const fetchTeam            = createAsyncThunk('team/fetchAll',        async (_, { rejectWithValue }) => { try { return await api.getAllMembers(); } catch(e) { return rejectWithValue(e.message); } });
export const fetchTeamByStartup   = createAsyncThunk('team/fetchByStartup',  async (name, { rejectWithValue }) => { try { return await api.getMembersByStartup(name); } catch(e) { return rejectWithValue(e.message); } });
export const fetchInvitations     = createAsyncThunk('team/fetchInvitations', async (email, { rejectWithValue }) => { try { return await api.getInvitationsByEmail(email); } catch(e) { return rejectWithValue(e.message); } });
export const inviteMember         = createAsyncThunk('team/invite',          async (body, { rejectWithValue }) => { try { return await api.inviteMember(body); } catch(e) { return rejectWithValue(e.message); } });
export const joinStartup          = createAsyncThunk('team/join',            async (body, { rejectWithValue }) => { try { return await api.joinStartup(body); } catch(e) { return rejectWithValue(e.message); } });
export const deleteMember         = createAsyncThunk('team/delete',          async (id, { rejectWithValue }) => { try { await api.deleteMember(id); return id; } catch(e) { return rejectWithValue(e.message); } });

const teamSlice = createSlice({
  name: 'team',
  initialState: { members: [], invitations: [], status: 'idle', error: null },
  reducers: {},
  extraReducers: (b) => {
    b
      .addCase(fetchTeam.pending,   (s) => { s.status='loading'; s.error=null; })
      .addCase(fetchTeam.fulfilled, (s,a) => { s.status='succeeded'; s.members=a.payload; })
      .addCase(fetchTeam.rejected,  (s,a) => { s.status='failed'; s.error=a.payload; })
      .addCase(fetchTeamByStartup.fulfilled, (s,a) => { s.members=a.payload; })
      .addCase(fetchInvitations.fulfilled,   (s,a) => { s.invitations=a.payload; })
      .addCase(inviteMember.fulfilled,       (s,a) => { s.invitations.unshift(a.payload); })
      .addCase(joinStartup.fulfilled,        (s,a) => { s.members.unshift(a.payload); s.invitations = s.invitations.filter(i => i.id !== a.meta.arg.invitationId); })
      .addCase(deleteMember.fulfilled,       (s,a) => { s.members=s.members.filter(x=>x.id!==a.payload); });
  },
});

export const selectMembers     = (s) => s.team.members;
export const selectInvitations = (s) => s.team.invitations;
export const selectTeamStatus  = (s) => s.team.status;
export const selectTeamError   = (s) => s.team.error;
export default teamSlice.reducer;
