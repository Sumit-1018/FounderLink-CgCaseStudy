import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../api/apiClient';

// Fetch messages this user sent
export const fetchSentMessages = createAsyncThunk(
  'messages/fetchSent',
  async (email, { rejectWithValue }) => {
    try { return await api.getMessagesBySender(email); }
    catch(e) { return rejectWithValue(e.message); }
  }
);

// Fetch messages this user received
export const fetchReceivedMessages = createAsyncThunk(
  'messages/fetchReceived',
  async (email, { rejectWithValue }) => {
    try { return await api.getMessagesByReceiver(email); }
    catch(e) { return rejectWithValue(e.message); }
  }
);

// Fetch ONE direction of a conversation (me → other)
export const fetchConversationOut = createAsyncThunk(
  'messages/conversationOut',
  async ({ me, other }, { rejectWithValue }) => {
    try { return await api.getConversation(me, other); }
    catch(e) { return rejectWithValue(e.message); }
  }
);

// Fetch OTHER direction of a conversation (other → me)
export const fetchConversationIn = createAsyncThunk(
  'messages/conversationIn',
  async ({ me, other }, { rejectWithValue }) => {
    try { return await api.getConversation(other, me); }
    catch(e) { return rejectWithValue(e.message); }
  }
);

export const sendMessage = createAsyncThunk(
  'messages/send',
  async (body, { rejectWithValue }) => {
    try { return await api.sendMessage(body); }
    catch(e) { return rejectWithValue(e.message); }
  }
);

const messageSlice = createSlice({
  name: 'messages',
  initialState: {
    sent:         [],
    received:     [],
    conversation: [],   // merged bidirectional view
    status:       'idle',
    error:        null,
    activeReceiver: null,
  },
  reducers: {
    setActiveReceiver(state, action) {
      state.activeReceiver = action.payload;
      state.conversation   = []; // clear when switching contact
    },
  },
  extraReducers: (b) => {
    b
      .addCase(fetchSentMessages.fulfilled,    (s,a) => { s.sent     = a.payload ?? []; })
      .addCase(fetchReceivedMessages.fulfilled,(s,a) => { s.received = a.payload ?? []; })

      // Merge both directions, sort by id
      .addCase(fetchConversationOut.fulfilled, (s,a) => {
        const existing = s.conversation.filter(m => m.senderEmail !== s.sent[0]?.senderEmail);
        s.conversation = [...s.conversation.filter(m => !a.payload?.some(p => p.id === m.id)),
                          ...(a.payload ?? [])]
                         .sort((a,b) => (a.id ?? 0) - (b.id ?? 0));
        s.status = 'succeeded';
      })
      .addCase(fetchConversationIn.fulfilled, (s,a) => {
        s.conversation = [...s.conversation.filter(m => !a.payload?.some(p => p.id === m.id)),
                          ...(a.payload ?? [])]
                         .sort((a,b) => (a.id ?? 0) - (b.id ?? 0));
        s.status = 'succeeded';
      })

      .addCase(sendMessage.fulfilled, (s,a) => {
        if (a.payload) s.conversation.push(a.payload);
      });
  },
});

export const { setActiveReceiver } = messageSlice.actions;

// Selectors
export const selectSentMessages     = (s) => s.messages.sent;
export const selectReceivedMessages = (s) => s.messages.received;
export const selectConversation     = (s) => s.messages.conversation;
export const selectActiveReceiver   = (s) => s.messages.activeReceiver;
export const selectMessageStatus    = (s) => s.messages.status;

// All unique people this user has talked to (sent OR received)
export const selectContacts = (email) => (s) => {
  const sent     = s.messages.sent     ?? [];
  const received = s.messages.received ?? [];
  const all = [
    ...sent.map(m => m.receiverEmail),
    ...received.map(m => m.senderEmail),
  ].filter(e => e && e !== email);
  return [...new Set(all)];
};

export default messageSlice.reducer;
