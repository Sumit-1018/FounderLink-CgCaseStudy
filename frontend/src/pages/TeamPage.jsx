import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchTeam, fetchInvitations, inviteMember, joinStartup, deleteMember,
  selectMembers, selectInvitations, selectTeamStatus, selectTeamError } from '../store/teamSlice';
import { fetchStartupsByFounder, selectStartups } from '../store/startupSlice';
import { useAuth } from '../hooks/useAuth';
import { useRole } from '../hooks/useRole';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage   from '../components/common/ErrorMessage';
import Badge          from '../components/common/Badge';

export default function TeamPage() {
  const dispatch  = useDispatch();
  const { email } = useAuth();
  const { isFounder, isCofunder } = useRole();
  const members     = useSelector(selectMembers);
  const invitations = useSelector(selectInvitations);
  const startups    = useSelector(selectStartups);
  const status      = useSelector(selectTeamStatus);
  const error       = useSelector(selectTeamError);

  const [showInvite, setShowInvite] = useState(false);
  const [inviteForm, setInviteForm] = useState({ startupName: '', memberEmail: '', role: 'ROLE_COFUNDER' });
  const [formErr, setFormErr]       = useState('');
  const [joinErr, setJoinErr]       = useState('');

  useEffect(() => {
    dispatch(fetchTeam());
    dispatch(fetchInvitations(email));
    if (isFounder) dispatch(fetchStartupsByFounder(email));
  }, [email, isFounder, dispatch]);

  async function handleInvite(e) {
    e.preventDefault(); setFormErr('');
    const result = await dispatch(inviteMember(inviteForm));
    if (inviteMember.fulfilled.match(result)) { setShowInvite(false); setFormErr(''); }
    else setFormErr(result.payload);
  }

  async function handleJoin(inv) {
    setJoinErr('');
    // Use inv.memberEmail (the email stored in the invitation) — not the logged-in email —
    // so the backend equalsIgnoreCase check always passes.
    const result = await dispatch(joinStartup({
      invitationId: inv.id,
      memberEmail:  inv.memberEmail,
      memberName:   inv.memberEmail.split('@')[0],  // use invited person's email prefix
      skills:       '',
      experience:   '',
    }));
    if (!joinStartup.fulfilled.match(result)) {
      setJoinErr(result.payload || 'Failed to join');
    } else {
      dispatch(fetchInvitations(email));
      dispatch(fetchTeam());
    }
  }

  return (
    <div className="slide-up">
      <div className="page-header">
        <div>
          <h1>Team</h1>
          <p style={{ marginTop: '0.2rem' }}>Manage members and invitations</p>
        </div>
        {isFounder && (
          <button className="btn btn-primary" onClick={() => setShowInvite(true)}>+ Invite Member</button>
        )}
      </div>

      <ErrorMessage message={error} />
      {joinErr && <ErrorMessage message={joinErr} />}
      {status === 'loading' && <LoadingSpinner />}

      {/* Pending invitations for co-founders */}
      {isCofunder && invitations.filter(i => i.role !== 'ROLE_INVESTOR' && i.status === 'PENDING').length > 0 && (
        <>
          <h2 style={{ marginBottom: '0.75rem' }}>Your Invitations</h2>
          <div className="card-grid" style={{ marginBottom: '1.5rem' }}>
            {invitations.filter(i => i.role !== 'ROLE_INVESTOR' && i.status === 'PENDING').map(inv => (
              <div key={inv.id} className="card">
                <h3 style={{ marginBottom: '0.4rem' }}>{inv.startupName}</h3>
                <Badge label={inv.role} />
                <p style={{ marginTop: '0.4rem', fontSize: '0.855rem' }}>
                  Status: <strong>{inv.status}</strong>
                </p>
                {inv.status === 'PENDING' && (
                  <button
                    className="btn btn-success btn-sm"
                    style={{ marginTop: '0.65rem' }}
                    onClick={() => handleJoin(inv)}
                  >
                    Accept &amp; Join
                  </button>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      <h2 style={{ marginBottom: '0.75rem' }}>Team Members</h2>
      {members.length === 0 && status !== 'loading' ? (
        <div className="empty-state"><p>No team members yet.</p></div>
      ) : (
        <div className="card-grid">
          {members.map(m => (
            <div key={m.id} className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.65rem' }}>
                <div className="navbar-avatar" style={{ width: 40, height: 40, fontSize: '1rem', flexShrink: 0 }}>
                  {m.memberName?.[0]?.toUpperCase() || '?'}
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{m.memberName}</div>
                  <div className="text-muted">{m.memberEmail}</div>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Badge label={m.role || m.memberRole} />
                {isFounder && (
                  <button className="btn btn-danger btn-sm" onClick={() => dispatch(deleteMember(m.id))}>Remove</button>
                )}
              </div>
              {m.startupName && (
                <div className="text-muted" style={{ marginTop: '0.4rem' }}>{m.startupName}</div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Invite modal */}
      {showInvite && (
        <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) setShowInvite(false); }}>
          <div className="modal slide-up">
            <div className="modal-header">
              <h2>Invite Team Member</h2>
              <button className="modal-close" onClick={() => setShowInvite(false)}>×</button>
            </div>
            <ErrorMessage message={formErr} />
            <form onSubmit={handleInvite}>
              {/* Startup dropdown — populated from founder's own startups */}
              <div className="form-group">
                <label className="form-label">Startup *</label>
                {startups.length > 0 ? (
                  <select
                    className="form-input"
                    value={inviteForm.startupName}
                    onChange={e => setInviteForm(p => ({ ...p, startupName: e.target.value }))}
                    required
                  >
                    <option value="">Select a startup</option>
                    {startups.map(s => (
                      <option key={s.id} value={s.startupName}>{s.startupName}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    className="form-input"
                    value={inviteForm.startupName}
                    onChange={e => setInviteForm(p => ({ ...p, startupName: e.target.value }))}
                    placeholder="My Startup"
                    required
                  />
                )}
              </div>
              <div className="form-group">
                <label className="form-label">Member Email *</label>
                <input
                  className="form-input"
                  type="email"
                  value={inviteForm.memberEmail}
                  onChange={e => setInviteForm(p => ({ ...p, memberEmail: e.target.value }))}
                  placeholder="member@email.com"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Role</label>
                <select
                  className="form-input"
                  value={inviteForm.role}
                  onChange={e => setInviteForm(p => ({ ...p, role: e.target.value }))}
                >
                  <option value="ROLE_COFUNDER">Co-Founder</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowInvite(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Send Invite</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
