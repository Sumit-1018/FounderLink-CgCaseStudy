import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../api/apiClient';

// Persist auth to localStorage
function saveAuth(data) {
  localStorage.setItem('fl_auth', JSON.stringify(data));
}
function clearAuth() {
  localStorage.removeItem('fl_auth');
}
function loadAuth() {
  try { return JSON.parse(localStorage.getItem('fl_auth') || 'null'); } catch { return null; }
}

const persisted = loadAuth();

// ── Thunks ──────────────────────────────────────────────────────
export const registerThunk = createAsyncThunk('auth/register', async (body, { rejectWithValue }) => {
  try { return await api.register(body); }
  catch (e) { return rejectWithValue(e.message); }
});

export const loginThunk = createAsyncThunk('auth/login', async (body, { rejectWithValue }) => {
  try { return await api.login(body); }
  catch (e) { return rejectWithValue(e.message); }
});

// ── Slice ────────────────────────────────────────────────────────
const authSlice = createSlice({
  name: 'auth',
  initialState: persisted || {
    token:    null,
    email:    null,
    fullName: null,
    role:     null,
    status:   'idle',   // idle | loading | succeeded | failed
    error:    null,
  },
  reducers: {
    logout(state) {
      state.token = null;
      state.email = null;
      state.fullName = null;
      state.role = null;
      state.status = 'idle';
      state.error = null;
      clearAuth();
    },
    clearError(state) { state.error = null; },
  },
  extraReducers: (builder) => {
    // Register
    builder
      .addCase(registerThunk.pending, (state) => { state.status = 'loading'; state.error = null; })
      .addCase(registerThunk.fulfilled, (state, { payload }) => {
        state.status = 'succeeded';
        state.token    = payload.token;
        state.email    = payload.email;
        state.fullName = payload.fullName;
        state.role     = payload.role;
        saveAuth({ token: payload.token, email: payload.email, fullName: payload.fullName, role: payload.role });
      })
      .addCase(registerThunk.rejected, (state, { payload }) => { state.status = 'failed'; state.error = payload; });

    // Login
    builder
      .addCase(loginThunk.pending, (state) => { state.status = 'loading'; state.error = null; })
      .addCase(loginThunk.fulfilled, (state, { payload }) => {
        state.status = 'succeeded';
        state.token    = payload.token;
        state.email    = payload.email;
        state.fullName = payload.fullName;
        state.role     = payload.role;
        saveAuth({ token: payload.token, email: payload.email, fullName: payload.fullName, role: payload.role });
      })
      .addCase(loginThunk.rejected, (state, { payload }) => { state.status = 'failed'; state.error = payload; });
  },
});

export const { logout, clearError } = authSlice.actions;

// ── Selectors ────────────────────────────────────────────────────
export const selectAuth     = (s) => s.auth;
export const selectToken    = (s) => s.auth.token;
export const selectEmail    = (s) => s.auth.email;
export const selectFullName = (s) => s.auth.fullName;
export const selectRole     = (s) => s.auth.role;
export const selectIsLoggedIn = (s) => !!s.auth.token;

export default authSlice.reducer;
