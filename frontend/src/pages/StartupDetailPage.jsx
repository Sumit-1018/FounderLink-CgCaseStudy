import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { fetchStartupById, selectSelectedStartup, selectStartupStatus } from '../store/startupSlice';
import { fetchTeamByStartup, selectMembers } from '../store/teamSlice';
import LoadingSpinner from '../components/common/LoadingSpinner';
import Badge from '../components/common/Badge';

export default function StartupDetailPage() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const startup = useSelector(selectSelectedStartup);
  const status = useSelector(selectStartupStatus);
  const members = useSelector(selectMembers);

  useEffect(() => { dispatch(fetchStartupById(id)); }, [id, dispatch]);
  useEffect(() => { if (startup?.startupName) dispatch(fetchTeamByStartup(startup.startupName)); }, [startup?.startupName, dispatch]);

  if (status === 'loading' || !startup) return <LoadingSpinner />;

  return (
    <div className="slide-up">
      <button className="btn btn-secondary btn-sm" style={{ marginBottom: '1.5rem' }} onClick={() => navigate(-1)}>← Back</button>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:'1rem' }}>
          <div>
            <h1 style={{ marginBottom: '0.5rem' }}>{startup.startupName}</h1>
            <div style={{ display:'flex', gap:'0.75rem', flexWrap:'wrap' }}>
              <Badge label={startup.fundingStage} />
              <span className="badge badge-muted">{startup.industry}</span>
            </div>
          </div>
          <div style={{ textAlign:'right' }}>
            <div style={{ fontSize:'1.75rem', fontWeight:800, color:'var(--accent-light)' }}>₹{startup.fundingGoal?.toLocaleString()}</div>
            <div className="text-muted">Funding Goal</div>
          </div>
        </div>
        <hr className="divider" />
        <p style={{ lineHeight:1.8 }}>{startup.description}</p>
        <hr className="divider" />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
          <div>
            <div className="text-muted">Founder</div>
            <div style={{ fontWeight: 600, marginTop: '0.25rem', wordBreak: 'break-all' }}>{startup.founderEmail}</div>
          </div>
          <div>
            <div className="text-muted">Location</div>
            <div style={{ fontWeight: 600, marginTop: '0.25rem' }}>{startup.location || 'India'}</div>
          </div>
        </div>
      </div>
      <h2 style={{ marginBottom: '1rem' }}>Team Members</h2>
      {members.length === 0 ? (
        <div className="empty-state"><p>No team members yet.</p></div>
      ) : (
        <div className="card-grid">
          {members.map(m => (
            <div key={m.id} className="card">
              <div style={{ display:'flex', alignItems:'center', gap:'0.75rem', marginBottom:'0.75rem' }}>
                <div className="navbar-avatar" style={{ width:40, height:40, fontSize:'1rem' }}>{m.memberName?.[0] || '?'}</div>
                <div>
                  <div style={{ fontWeight:600 }}>{m.memberName}</div>
                  <div className="text-muted">{m.memberEmail}</div>
                </div>
              </div>
              <Badge label={m.role || m.memberRole} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
