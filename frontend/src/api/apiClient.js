// Central API client — all calls go through Vite proxy → localhost:6003
const BASE = '/api';

function getToken() {
  try {
    const state = JSON.parse(localStorage.getItem('fl_auth') || '{}');
    return state.token || null;
  } catch {
    return null;
  }
}

function authHeaders(extra = {}) {
  const token = getToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  };
}

async function request(method, path, body = null) {
  const options = {
    method,
    headers: authHeaders(),
  };
  if (body) options.body = JSON.stringify(body);

  const res = await fetch(`${BASE}${path}`, options);

  if (!res.ok) {
    let errMsg = `Error ${res.status}`;
    try {
      const data = await res.json();
      // Try field-level validation errors first (Spring Boot @Valid)
      if (Array.isArray(data.errors) && data.errors.length > 0) {
        errMsg = data.errors.map(e => e.defaultMessage || e.message).filter(Boolean).join(', ');
      } else {
        errMsg = data.message || data.detail || data.error || data.title || errMsg;
        // Discard generic strings that aren't helpful
        if (errMsg === 'Bad Request' || errMsg === 'No message available') errMsg = `Error ${res.status}`;
      }
    } catch {}
    throw new Error(errMsg);
  }

  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

export const api = {
  // Auth
  register: (body) => request('POST', '/auth/register', body),
  login:    (body) => request('POST', '/auth/login', body),

  // Users
  createProfile:   (body)     => request('POST', '/users', body),
  getProfileByEmail:(email)   => request('GET',  `/users/email/${email}`),
  updateProfile:   (id, body) => request('PUT',  `/users/${id}`, body),

  // Startups
  getAllStartups:       ()       => request('GET',  '/startups'),
  getStartupById:      (id)     => request('GET',  `/startups/${id}`),
  getStartupsByFounder:(email)  => request('GET',  `/startups/founder/${email}`),
  createStartup:       (body)   => request('POST', '/startups', body),
  updateStartup:       (id, b)  => request('PUT',  `/startups/${id}`, b),
  deleteStartup:       (id)     => request('DELETE',`/startups/${id}`),

  // Investments
  getAllInvestments:       ()      => request('GET',  '/investments'),
  getInvestmentsByEmail:  (email) => request('GET',  `/investments/investor/${email}`),
  getInvestmentsByFounder:(email) => request('GET',  `/investments/founder/${email}`),
  createInvestment:       (body)  => request('POST', '/investments', body),
  approveInvestment:      (id)    => request('PUT',  `/investments/${id}/approve`),
  rejectInvestment:       (id)    => request('PUT',  `/investments/${id}/reject`),
  deleteInvestment:       (id)    => request('DELETE',`/investments/${id}`),

  // Team
  getAllMembers:      ()       => request('GET',  '/teams'),
  getMembersByStartup:(name)  => request('GET',  `/teams/startup/${name}`),
  inviteMember:      (body)   => request('POST', '/teams/invite', body),
  joinStartup:       (body)   => request('POST', '/teams/join', body),
  getInvitationsByEmail:(email)=> request('GET', `/teams/invitations/${email}`),
  deleteMember:      (id)     => request('DELETE',`/teams/${id}`),

  // Messages
  sendMessage:          (body)             => request('POST', '/messages', body),
  getConversation:      (me, other)        => request('GET',  `/messages/conversation?senderEmail=${me}&receiverEmail=${other}`),
  getMessagesBySender:  (email)            => request('GET',  `/messages/sender/${email}`),
  getMessagesByReceiver:(email)            => request('GET',  `/messages/receiver/${email}`),

  // Notifications
  getNotificationsByEmail:(email) => request('GET',  `/notifications/user/${email}`),
  getUnreadByEmail:       (email) => request('GET',  `/notifications/unread/${email}`),
  markAsRead:             (id)    => request('PUT',  `/notifications/${id}/read`),
  deleteNotification:     (id)    => request('DELETE',`/notifications/${id}`),
};
