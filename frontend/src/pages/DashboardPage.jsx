import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useRole } from '../hooks/useRole';
import { fetchStartups, fetchStartupsByFounder, selectStartups } from '../store/startupSlice';
import { fetchInvestments, fetchInvestmentsByEmail, fetchInvestmentsByFounder, selectInvestments } from '../store/investmentSlice';
import { fetchNotifications, selectNotifications, selectUnreadCount } from '../store/notificationSlice';
import { fetchTeam, selectMembers } from '../store/teamSlice';
import LoadingSpinner from '../components/common/LoadingSpinner';

export default function DashboardPage() {
  const dispatch  = useDispatch();
  const { email, fullName } = useAuth();
  const { isFounder, isInvestor, isCofunder } = useRole();

  const startups      = useSelector(selectStartups);
  const investments   = useSelector(selectInvestments);
  const notifications = useSelector(selectNotifications);
  const members       = useSelector(selectMembers);
  const unread        = useSelector(selectUnreadCount);

  useEffect(() => {
    if (!email) return;
    if (isFounder) {
      dispatch(fetchStartupsByFounder(email));
      dispatch(fetchInvestmentsByFounder(email));
      dispatch(fetchTeam());
    } else if (isInvestor) {
      dispatch(fetchStartups());
      dispatch(fetchInvestmentsByEmail(email));
    } else if (isCofunder) {
      dispatch(fetchStartups());
      dispatch(fetchTeam());
    } else {
      dispatch(fetchStartups());
      dispatch(fetchInvestments());
    }
    dispatch(fetchNotifications(email));
  }, [email]);

  const pending  = investments.filter(i => i.status === 'PENDING').length;
  const approved = investments.filter(i => i.status === 'APPROVED').length;

  return (
    <div className="slide-up">
      <div className="page-header">
        <div>
          <h1>Hello, {fullName?.split(' ')[0]}</h1>
          <p style={{ marginTop: '0.2rem' }}>Here's an overview of your activity</p>
        </div>
      </div>

      <div className="stats-grid">
        {(isFounder || !isInvestor) && (
          <div className="stat-tile">
            <div className="stat-label">{isFounder ? 'My Startups' : 'Total Startups'}</div>
            <div className="stat-value">{startups.length}</div>
          </div>
        )}
        {(isFounder || isInvestor) && (
          <div className="stat-tile">
            <div className="stat-label">Investments</div>
            <div className="stat-value">{investments.length}</div>
          </div>
        )}
        {(isFounder || isInvestor) && (
          <div className="stat-tile">
            <div className="stat-label">Pending</div>
            <div className="stat-value">{pending}</div>
          </div>
        )}
        {(isFounder || isInvestor) && (
          <div className="stat-tile">
            <div className="stat-label">Approved</div>
            <div className="stat-value">{approved}</div>
          </div>
        )}
        {(isFounder || isCofunder) && (
          <div className="stat-tile">
            <div className="stat-label">Team Members</div>
            <div className="stat-value">{members.length}</div>
          </div>
        )}
        <div className="stat-tile">
          <div className="stat-label">Unread</div>
          <div className="stat-value">{unread}</div>
        </div>
      </div>

      <h2 style={{ marginBottom: '0.75rem' }}>Quick Actions</h2>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', marginBottom: '2rem' }}>
        {isFounder  && <Link to="/startups"      className="btn btn-primary">Create Startup</Link>}
        {isInvestor && <Link to="/startups"      className="btn btn-primary">Browse Startups</Link>}
        {isCofunder && <Link to="/startups"      className="btn btn-primary">Find a Startup</Link>}
        <Link to="/messages"      className="btn btn-secondary">Messages</Link>
        <Link to="/notifications" className="btn btn-secondary">
          Notifications {unread > 0 && `(${unread})`}
        </Link>
        {(isFounder || isCofunder) && <Link to="/team" className="btn btn-secondary">Team</Link>}
      </div>

      {notifications.length > 0 && (
        <>
          <h2 style={{ marginBottom: '0.75rem' }}>Recent Notifications</h2>
          <div className="card" style={{ padding: 0 }}>
            {notifications.slice(0, 5).map(n => (
              <div key={n.id} className={`notification-item ${!n.read ? 'unread' : ''}`}>
                {!n.read && <div className="notification-dot" />}
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{n.title}</div>
                  <div className="text-muted">{n.message}</div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
