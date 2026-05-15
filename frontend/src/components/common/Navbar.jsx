import { useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useSelector } from 'react-redux';
import { selectUnreadCount } from '../../store/notificationSlice';

const PAGE_TITLES = {
  '/':              'Dashboard',
  '/startups':      'Startups',
  '/investments':   'Investments',
  '/team':          'Team',
  '/messages':      'Messages',
  '/notifications': 'Notifications',
  '/profile':       'Profile',
};

const ROLE_LABELS = {
  ROLE_FOUNDER:  'Founder',
  ROLE_INVESTOR: 'Investor',
  ROLE_COFUNDER: 'Co-Founder',
  ROLE_ADMIN:    'Admin',
};

export default function Navbar() {
  const { fullName, role } = useAuth();
  const unread = useSelector(selectUnreadCount);
  const { pathname } = useLocation();

  const baseTitle = Object.entries(PAGE_TITLES)
    .find(([k]) => pathname === k || (k !== '/' && pathname.startsWith(k + '/')))?.[1]
    || 'FounderLink';

  const roleLabel = ROLE_LABELS[role] || '';

  useEffect(() => {
    document.title = `${baseTitle} — FounderLink`;
  }, [baseTitle]);

  const initials = fullName?.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) || '?';

  return (
    <header className="navbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <span className="navbar-title">{baseTitle}</span>
        {roleLabel && (
          <span className="badge badge-muted" style={{ fontSize: '0.67rem' }}>
            {roleLabel}
          </span>
        )}
      </div>

      <div className="navbar-right">
        {unread > 0 && (
          <span className="badge badge-danger" style={{ fontSize: '0.7rem' }}>
            {unread} unread
          </span>
        )}
        <div className="navbar-user">
          <div className="navbar-avatar">{initials}</div>
          <div>
            <div className="navbar-name">{fullName || 'User'}</div>
            {roleLabel && (
              <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>{roleLabel}</div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
