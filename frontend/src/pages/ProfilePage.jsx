import { useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { api } from '../api/apiClient';
import Badge from '../components/common/Badge';
import ErrorMessage from '../components/common/ErrorMessage';
import LoadingSpinner from '../components/common/LoadingSpinner';

export default function ProfilePage() {
  const { email, fullName, role } = useAuth();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [form, setForm]       = useState({});
  const [error, setError]     = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    api.getProfileByEmail(email)
      .then(data => { setProfile(data); setForm(data); })
      .catch(() => { setProfile(null); setForm({ fullName, email, role, phone: '', city: '', bio: '', skills: '', linkedinUrl: '' }); })
      .finally(() => setLoading(false));
  }, [email]);

  function handleChange(e) { setForm(p => ({ ...p, [e.target.name]: e.target.value })); }

  async function handleSave(e) {
    e.preventDefault(); setError(''); setSuccess('');
    try {
      let data;
      if (profile?.id) data = await api.updateProfile(profile.id, form);
      else             data = await api.createProfile(form);
      setProfile(data); setForm(data); setEditing(false);
      setSuccess('Profile saved.');
    } catch (err) { setError(err.message); }
  }

  if (loading) return <LoadingSpinner />;

  const initials = fullName?.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) || '?';

  return (
    <div className="slide-up" style={{ maxWidth: 680 }}>
      <h1 style={{ marginBottom: '1.25rem' }}>Profile</h1>
      <ErrorMessage message={error} />
      {success && (
        <div style={{ background: '#e6f4ea', border: '1px solid #c6e6d0', borderRadius: 'var(--radius-md)', padding: '0.6rem 0.9rem', color: 'var(--sea-green)', marginBottom: '0.9rem', fontSize: '0.855rem' }}>
          {success}
        </div>
      )}

      {!editing ? (
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.1rem', marginBottom: '1.25rem' }}>
            <div className="navbar-avatar" style={{ width: 64, height: 64, fontSize: '1.5rem' }}>{initials}</div>
            <div>
              <h2 style={{ marginBottom: '0.2rem' }}>{profile?.fullName || fullName}</h2>
              <div className="text-muted" style={{ marginBottom: '0.4rem' }}>{email}</div>
              <Badge label={role} />
            </div>
          </div>
          <hr className="divider" />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: '1rem' }}>
            {[
              { label: 'City',     value: profile?.city },
              { label: 'Phone',    value: profile?.phone },
              { label: 'Skills',   value: profile?.skills },
              { label: 'LinkedIn', value: profile?.linkedinUrl },
            ].map(f => f.value && (
              <div key={f.label}>
                <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{f.label}</div>
                <div style={{ fontWeight: 500, marginTop: '0.2rem', fontSize: '0.875rem' }}>{f.value}</div>
              </div>
            ))}
          </div>
          {profile?.bio && (
            <>
              <hr className="divider" />
              <p style={{ lineHeight: 1.8 }}>{profile.bio}</p>
            </>
          )}
          <hr className="divider" />
          <button className="btn btn-primary" onClick={() => setEditing(true)}>Edit Profile</button>
        </div>
      ) : (
        <div className="card">
          <form onSubmit={handleSave}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group"><label className="form-label">Full Name</label><input className="form-input" name="fullName" value={form.fullName || ''} onChange={handleChange} /></div>
              <div className="form-group"><label className="form-label">Email</label><input className="form-input" name="email" value={form.email || ''} disabled /></div>
              <div className="form-group"><label className="form-label">Phone</label><input className="form-input" name="phone" value={form.phone || ''} onChange={handleChange} placeholder="+91-9876543210" /></div>
              <div className="form-group"><label className="form-label">City</label><input className="form-input" name="city" value={form.city || ''} onChange={handleChange} placeholder="Bengaluru" /></div>
              <div className="form-group"><label className="form-label">Skills</label><input className="form-input" name="skills" value={form.skills || ''} onChange={handleChange} placeholder="React, Finance, Design..." /></div>
              <div className="form-group"><label className="form-label">LinkedIn URL</label><input className="form-input" name="linkedinUrl" value={form.linkedinUrl || ''} onChange={handleChange} placeholder="https://linkedin.com/in/..." /></div>
            </div>
            <div className="form-group">
              <label className="form-label">Bio</label>
              <textarea className="form-input" name="bio" value={form.bio || ''} onChange={handleChange} placeholder="A short bio..." />
            </div>
            <div style={{ display: 'flex', gap: '0.6rem' }}>
              <button type="submit" className="btn btn-primary">Save Profile</button>
              <button type="button" className="btn btn-secondary" onClick={() => setEditing(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
