import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchSentMessages, fetchReceivedMessages,
  fetchConversationOut, fetchConversationIn,
  sendMessage, setActiveReceiver,
  selectConversation, selectActiveReceiver, selectContacts,
} from '../store/messageSlice';
import { useAuth } from '../hooks/useAuth';

export default function MessagesPage() {
  const dispatch  = useDispatch();
  const { email } = useAuth();

  const conversation   = useSelector(selectConversation);
  const activeReceiver = useSelector(selectActiveReceiver);
  const contacts       = useSelector(selectContacts(email));

  const [content, setContent]         = useState('');
  const [newReceiver, setNewReceiver] = useState('');

  useEffect(() => {
    if (!email) return;
    dispatch(fetchSentMessages(email));
    dispatch(fetchReceivedMessages(email));
  }, [email, dispatch]);

  useEffect(() => {
    if (!activeReceiver || !email) return;
    dispatch(fetchConversationOut({ me: email, other: activeReceiver }));
    dispatch(fetchConversationIn({ me: email, other: activeReceiver }));
  }, [activeReceiver, email, dispatch]);

  function selectContact(contact) {
    dispatch(setActiveReceiver(contact));
    setNewReceiver('');
  }

  async function handleSend(e) {
    e.preventDefault();
    const receiver = activeReceiver || newReceiver.trim();
    if (!receiver || !content.trim()) return;

    await dispatch(sendMessage({
      senderEmail:   email,
      receiverEmail: receiver,
      subject:       'Message',   // backend requires this field; not shown in UI
      content,
    }));
    setContent('');

    if (!activeReceiver) {
      dispatch(setActiveReceiver(receiver));
      setNewReceiver('');
      dispatch(fetchSentMessages(email));
    }
  }

  const chatPartner = activeReceiver || newReceiver;

  return (
    <div className="slide-up">
      <h1 style={{ marginBottom: '1rem' }}>Messages</h1>

      <div className="messages-layout">
        {/* Contacts panel */}
        <div className="conversations-panel">
          <div style={{
            padding: '0.65rem 1rem',
            borderBottom: '1px solid var(--border)',
            fontWeight: 700, fontSize: '0.68rem',
            color: 'var(--text-muted)',
            textTransform: 'uppercase', letterSpacing: '0.06em',
          }}>
            Conversations
          </div>

          {contacts.length === 0 && (
            <div style={{ padding: '1rem', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              No conversations yet
            </div>
          )}

          {contacts.map(c => (
            <div
              key={c}
              className={`conversation-item ${activeReceiver === c ? 'active' : ''}`}
              onClick={() => selectContact(c)}
            >
              <div style={{ fontWeight: 600, fontSize: '0.82rem' }}>{c.split('@')[0]}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{c}</div>
            </div>
          ))}

          {/* New conversation */}
          <div style={{ padding: '0.75rem 1rem', borderTop: '1px solid var(--border)', marginTop: 'auto' }}>
            <div style={{ fontSize: '0.67rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.35rem' }}>
              New Chat
            </div>
            <input
              className="form-input"
              placeholder="recipient@email.com"
              value={newReceiver}
              onChange={e => { setNewReceiver(e.target.value); dispatch(setActiveReceiver(null)); }}
              style={{ fontSize: '0.8rem' }}
            />
          </div>
        </div>

        {/* Chat panel */}
        <div className="chat-panel">
          {chatPartner && (
            <div style={{
              padding: '0.65rem 1rem',
              borderBottom: '1px solid var(--border)',
              fontWeight: 600, fontSize: '0.85rem',
              background: '#fff',
            }}>
              {chatPartner}
            </div>
          )}

          <div className="chat-messages">
            {!chatPartner && (
              <div className="empty-state">
                <p>Select a contact or enter an email to start a conversation</p>
              </div>
            )}
            {conversation.map(m => {
              const isMine = m.senderEmail === email;
              return (
                <div key={m.id} style={{ display: 'flex', flexDirection: 'column', alignItems: isMine ? 'flex-end' : 'flex-start' }}>
                  <div className={`bubble ${isMine ? 'bubble-sent' : 'bubble-received'}`}>
                    {m.content}
                    <div className="bubble-meta">
                      {isMine ? 'You' : m.senderEmail?.split('@')[0]}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <form className="chat-input-bar" onSubmit={handleSend}>
            <input
              className="form-input"
              placeholder={chatPartner ? 'Type a message...' : 'Select a contact first'}
              value={content}
              onChange={e => setContent(e.target.value)}
              style={{ flex: 1 }}
              disabled={!chatPartner}
            />
            <button
              type="submit"
              className="btn btn-primary"
              disabled={!chatPartner || !content.trim()}
            >
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
