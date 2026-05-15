import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { fetchStartups, createStartup, deleteStartup, selectStartups, selectStartupStatus, selectStartupError } from '../store/startupSlice';
import { useAuth } from '../hooks/useAuth';
import { useRole } from '../hooks/useRole';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage   from '../components/common/ErrorMessage';
import Badge          from '../components/common/Badge';

const STAGES = ['IDEA', 'MVP', 'EARLY_TRACTION', 'SCALING'];

export default function StartupsPage() {
  const dispatch  = useDispatch();
  const { email } = useAuth();
  const { isFounder, isAdmin } = useRole();
  const startups  = useSelector(selectStartups);
  const status    = useSelector(selectStartupStatus);
  const error     = useSelector(selectStartupError);

  const [search, setSearch]     = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm]         = useState({ startupName: '', industry: '', fundingStage: 'IDEA', description: '', founderEmail: email || '', fundingGoal: '', location: '' });
  const [formErr, setFormErr]   = useState('');

  useEffect(() => { dispatch(fetchStartups()); }, [dispatch]);

  const filtered = startups.filter(s =>
    s.startupName?.toLowerCase().includes(search.toLowerCase()) ||
    s.industry?.toLowerCase().includes(search.toLowerCase())
  );

  function handleChange(e) { setForm(p => ({ ...p, [e.target.name]: e.target.value })); }

  async function handleCreate(e) {
    e.preventDefault(); setFormErr('');
    if (!form.startupName || !form.industry || !form.description || !form.fundingGoal) {
      setFormErr('Please fill all required fields.');
      return;
    }
    const result = await dispatch(createStartup({ ...form, founderEmail: email, fundingGoal: parseFloat(form.fundingGoal) }));
    if (createStartup.fulfilled.match(result)) setShowForm(false);
    else setFormErr(result.payload);
  }

  async function handleDelete(id) {
    if (window.confirm('Delete this startup?')) dispatch(deleteStartup(id));
  }

  return (
    <div className="slide-up">
      <div className="page-header">
        <div>
          <h1>Startups</h1>
          <p style={{ marginTop: '0.2rem' }}>Browse and connect with startups</p>
        </div>
        {isFounder && (
          <button className="btn btn-primary" onClick={() => setShowForm(true)}>+ New Startup</button>
        )}
      </div>

      <div style={{ marginBottom: '1.25rem' }}>
        <input
          className="form-input"
          style={{ maxWidth: 340 }}
          placeholder="Search by name or industry..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      <ErrorMessage message={error} />
      {status === 'loading' && <LoadingSpinner />}

      {filtered.length === 0 && status !== 'loading' && (
        <div className="empty-state">
          <p>No startups found.{isFounder && ' Create your first one.'}</p>
        </div>
      )}

      <div className="card-grid">
        {filtered.map(s => (
          <div key={s.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <h3>{s.startupName}</h3>
              <Badge label={s.fundingStage} />
            </div>
            <span className="badge badge-muted" style={{ width: 'fit-content' }}>{s.industry}</span>
            <p style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
              {s.description}
            </p>
            <div className="text-muted">
              {s.location && <span>{s.location} &nbsp;&bull;&nbsp; </span>}
              ₹{s.fundingGoal?.toLocaleString()}
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: 'auto', paddingTop: '0.4rem' }}>
              <Link to={`/startups/${s.id}`} className="btn btn-secondary btn-sm">View Details</Link>
              {((isFounder && s.founderEmail === email) || isAdmin) && (
                <button className="btn btn-danger btn-sm" onClick={() => handleDelete(s.id)}>Delete</button>
              )}
            </div>
          </div>
        ))}
      </div>

      {showForm && (
        <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) setShowForm(false); }}>
          <div className="modal slide-up">
            <div className="modal-header">
              <h2>Create Startup</h2>
              <button className="modal-close" onClick={() => setShowForm(false)}>×</button>
            </div>
            <ErrorMessage message={formErr} />
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label className="form-label">Startup Name *</label>
                <input className="form-input" name="startupName" value={form.startupName} onChange={handleChange} placeholder="My Startup" required />
              </div>
              <div className="form-group">
                <label className="form-label">Industry *</label>
                <input className="form-input" name="industry" value={form.industry} onChange={handleChange} placeholder="EdTech / FinTech / HealthTech" required />
              </div>
              <div className="form-group">
                <label className="form-label">Funding Stage</label>
                <select className="form-input" name="fundingStage" value={form.fundingStage} onChange={handleChange}>
                  {STAGES.map(s => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description * <span className="text-muted">(min 10 characters)</span></label>
                <textarea className="form-input" name="description" value={form.description} onChange={handleChange} placeholder="What problem does your startup solve? (at least 10 characters)" required minLength={10} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Funding Goal (₹) *</label>
                  <input className="form-input" type="number" name="fundingGoal" value={form.fundingGoal} onChange={handleChange} placeholder="5000000" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Location</label>
                  <input className="form-input" name="location" value={form.location} onChange={handleChange} placeholder="Bengaluru" />
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Startup</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
