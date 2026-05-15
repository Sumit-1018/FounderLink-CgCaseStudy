import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchNotifications, markAsRead, deleteNotification,
  selectNotifications, selectNotifStatus } from '../store/notificationSlice';
import { useAuth } from '../hooks/useAuth';
import LoadingSpinner from '../components/common/LoadingSpinner';
import Badge from '../components/common/Badge';

export default function NotificationsPage() {
  const dispatch      = useDispatch();
  const { email }     = useAuth();
  const notifications = useSelector(selectNotifications);
  const status        = useSelector(selectNotifStatus);

  useEffect(() => { dispatch(fetchNotifications(email)); }, [email, dispatch]);

  const unread = notifications.filter(n => !n.read);
  const read   = notifications.filter(n =>  n.read);

  function renderList(list) {
    return list.map(n => (
      <div key={n.id} className={`notification-item ${!n.read ? 'unread' : ''}`}>
        {!n.read && <div className="notification-dot" />}
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.2rem' }}>
            <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{n.title}</span>
            <Badge label={n.type} />
          </div>
          <p style={{ fontSize: '0.855rem' }}>{n.message}</p>
        </div>
        <div style={{ display: 'flex', gap: '0.4rem', flexShrink: 0 }}>
          {!n.read && (
            <button className="btn btn-secondary btn-sm" onClick={() => dispatch(markAsRead(n.id))}>
              Mark read
            </button>
          )}
          <button className="btn btn-danger btn-sm" onClick={() => dispatch(deleteNotification(n.id))}>
            ×
          </button>
        </div>
      </div>
    ));
  }

  return (
    <div className="slide-up">
      <div className="page-header">
        <div>
          <h1>Notifications</h1>
          <p style={{ marginTop: '0.2rem' }}>{unread.length} unread</p>
        </div>
        {unread.length > 0 && (
          <button className="btn btn-secondary" onClick={() => unread.forEach(n => dispatch(markAsRead(n.id)))}>
            Mark all as read
          </button>
        )}
      </div>

      {status === 'loading' && <LoadingSpinner />}

      {notifications.length === 0 && status !== 'loading' && (
        <div className="empty-state"><p>No notifications yet.</p></div>
      )}

      <div className="card" style={{ padding: 0, marginBottom: '1.5rem' }}>
        {unread.length > 0 && renderList(unread)}
        {read.length > 0 && (
          <>
            {unread.length > 0 && <hr className="divider" style={{ margin: 0 }} />}
            <div style={{ padding: '0.6rem 1rem', fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Read
            </div>
            {renderList(read)}
          </>
        )}
      </div>
    </div>
  );
}
