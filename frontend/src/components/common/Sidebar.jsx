import { NavLink, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { logout } from '../../store/authSlice';
import { useRole } from '../../hooks/useRole';

const NAV = [
  { to: '/',              label: 'Dashboard',     roles: null },
  { to: '/startups',      label: 'Startups',      roles: null },
  { to: '/investments',   label: 'Investments',   roles: ['ROLE_FOUNDER','ROLE_INVESTOR','ROLE_ADMIN'] },
  { to: '/team',          label: 'Team',          roles: ['ROLE_FOUNDER','ROLE_COFUNDER','ROLE_ADMIN'] },
  { to: '/messages',      label: 'Messages',      roles: null },
  { to: '/notifications', label: 'Notifications', roles: null },
  { to: '/profile',       label: 'Profile',       roles: null },
];

export default function Sidebar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { role } = useRole();

  function handleLogout() {
    dispatch(logout());
    navigate('/login', { replace: true });
  }

  const visible = NAV.filter(n => !n.roles || n.roles.includes(role));

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-mark">FL</div>
        <span className="sidebar-logo-text">FounderLink</span>
      </div>

      <nav className="sidebar-nav">
        <span className="sidebar-section-label">Menu</span>
        {visible.map(n => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.to === '/'}
            className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
          >
            {n.label}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <button className="sidebar-logout" onClick={handleLogout}>
          Logout
        </button>
      </div>
    </aside>
  );
}
