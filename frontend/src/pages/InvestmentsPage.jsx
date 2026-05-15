import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchInvestmentsByFounder, fetchInvestmentsByEmail, fetchInvestments,
  createInvestment, approveInvestment, rejectInvestment, deleteInvestment,
  clearInvestmentError,
  selectInvestments, selectInvestmentStatus, selectInvestmentError
} from '../store/investmentSlice';
import { fetchStartups, selectStartups } from '../store/startupSlice';
import { useAuth } from '../hooks/useAuth';
import { useRole } from '../hooks/useRole';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage   from '../components/common/ErrorMessage';
import Badge          from '../components/common/Badge';

export default function InvestmentsPage() {
  const dispatch   = useDispatch();
  const { email }  = useAuth();
  const { isFounder, isInvestor, isAdmin } = useRole();
  const investments = useSelector(selectInvestments);
  const status      = useSelector(selectInvestmentStatus);
  const error       = useSelector(selectInvestmentError);
  const startups    = useSelector(selectStartups);

  const [showForm, setShowForm]   = useState(false);
  const [form, setForm]           = useState({ startupName: '', founderEmail: '', notes: '', amountOffered: '' });
  const [formErr, setFormErr]     = useState('');
  const [actionErr, setActionErr] = useState('');
  const [expandedNote, setExpandedNote] = useState(null); // id of row with open note

  function refetch() {
    if (!email) return;
    if (isFounder)       dispatch(fetchInvestmentsByFounder(email));
    else if (isInvestor) dispatch(fetchInvestmentsByEmail(email));
    else                 dispatch(fetchInvestments());
  }

  useEffect(() => {
    dispatch(clearInvestmentError());
    refetch();
    dispatch(fetchStartups());
  }, [email, isFounder, isInvestor, dispatch]);

  function handleChange(e) { setForm(p => ({ ...p, [e.target.name]: e.target.value })); }

  function handleStartupSelect(e) {
    const s = startups.find(x => x.startupName === e.target.value);
    setForm(p => ({ ...p, startupName: e.target.value, founderEmail: s?.founderEmail || '' }));
  }

  async function handleCreate(e) {
    e.preventDefault(); setFormErr('');
    const result = await dispatch(createInvestment({
      ...form,
      investorEmail: email,
      investorName: email.split('@')[0],
      amountOffered: parseFloat(form.amountOffered),
    }));
    if (createInvestment.fulfilled.match(result)) {
      setShowForm(false);
      refetch();
    } else {
      setFormErr(result.payload);
    }
  }

  async function handleApprove(id) {
    setActionErr('');
    const result = await dispatch(approveInvestment(id));
    if (approveInvestment.rejected.match(result)) setActionErr(result.payload || 'Failed to approve');
    refetch();
  }

  async function handleReject(id) {
    setActionErr('');
    const result = await dispatch(rejectInvestment(id));
    if (rejectInvestment.rejected.match(result)) setActionErr(result.payload || 'Failed to reject');
    refetch();
  }

  return (
    <div className="slide-up">
      <div className="page-header">
        <div>
          <h1>Investments</h1>
          <p style={{ marginTop: '0.2rem' }}>
            {isFounder ? 'Investment offers received for your startups' : 'Your investment portfolio'}
          </p>
        </div>
        {isInvestor && (
          <button className="btn btn-primary" onClick={() => setShowForm(true)}>+ New Offer</button>
        )}
      </div>

      {error && !error.includes('503') && <ErrorMessage message={error} />}
      {actionErr && <ErrorMessage message={actionErr} />}
      {status === 'loading' && <LoadingSpinner />}

      {investments.length === 0 && status === 'succeeded' && (
        <div className="empty-state"><p>No investments yet.</p></div>
      )}

      {investments.length > 0 && (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Startup</th>
                <th>{isFounder ? 'Investor' : 'Founder'}</th>
                <th>Amount</th>
                <th>Status</th>
                {isFounder && <th>Note</th>}
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {investments.map(inv => (
                <>
                  <tr key={inv.id}>
                    <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{inv.startupName}</td>
                    <td style={{ color: 'var(--text-muted)' }}>
                      {isFounder ? inv.investorEmail : inv.founderEmail}
                    </td>
                    <td style={{ fontWeight: 600 }}>₹{inv.amountOffered?.toLocaleString()}</td>
                    <td><Badge label={inv.status} /></td>
                    {isFounder && (
                      <td>
                        {inv.notes ? (
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => setExpandedNote(expandedNote === inv.id ? null : inv.id)}
                          >
                            {expandedNote === inv.id ? 'Hide' : 'View note'}
                          </button>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                    )}
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        {isFounder && inv.status === 'PENDING' && (
                          <>
                            <button className="btn btn-success btn-sm" onClick={() => handleApprove(inv.id)}>Approve</button>
                            <button className="btn btn-danger btn-sm"  onClick={() => handleReject(inv.id)}>Reject</button>
                          </>
                        )}
                        {(isAdmin || (isInvestor && inv.investorEmail === email)) && (
                          <button className="btn btn-danger btn-sm" onClick={() => dispatch(deleteInvestment(inv.id))}>Delete</button>
                        )}
                      </div>
                    </td>
                  </tr>
                  {isFounder && expandedNote === inv.id && inv.notes && (
                    <tr className="notes-row" key={`note-${inv.id}`}>
                      <td colSpan={6} style={{ paddingTop: '0.25rem', paddingBottom: '0.75rem' }}>
                        <div className="notes-text">{inv.notes}</div>
                      </td>
                    </tr>
                  )}
                </>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) setShowForm(false); }}>
          <div className="modal slide-up">
            <div className="modal-header">
              <h2>Submit Investment Offer</h2>
              <button className="modal-close" onClick={() => setShowForm(false)}>×</button>
            </div>
            <ErrorMessage message={formErr} />
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label className="form-label">Startup *</label>
                <select className="form-input" name="startupName" value={form.startupName} onChange={handleStartupSelect} required>
                  <option value="">Select a startup</option>
                  {startups.map(s => <option key={s.id} value={s.startupName}>{s.startupName}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Amount (₹) *</label>
                <input className="form-input" type="number" name="amountOffered" value={form.amountOffered} onChange={handleChange} placeholder="1000000" required />
              </div>
              <div className="form-group">
                <label className="form-label">Note for Founder</label>
                <textarea className="form-input" name="notes" value={form.notes} onChange={handleChange} placeholder="Add any terms, equity expectations, or context..." />
              </div>
              <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Submit Offer</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
