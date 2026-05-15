import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { registerThunk, selectAuth } from '../store/authSlice';
import AuthLayout from '../layouts/AuthLayout';
import ErrorMessage from '../components/common/ErrorMessage';

const ROLES = [
  { value: 'ROLE_FOUNDER',  label: 'Founder — I am building a startup' },
  { value: 'ROLE_INVESTOR', label: 'Investor — I want to fund startups' },
  { value: 'ROLE_COFUNDER', label: 'Co-Founder — I want to join a startup' },
];

export default function RegisterPage() {
  const dispatch  = useDispatch();
  const navigate  = useNavigate();
  const { status, error } = useSelector(selectAuth);

  const [form, setForm] = useState({ fullName: '', email: '', password: '', role: 'ROLE_FOUNDER' });

  function handleChange(e) {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const result = await dispatch(registerThunk(form));
    if (registerThunk.fulfilled.match(result)) navigate('/', { replace: true });
  }

  return (
    <AuthLayout>
      <div className="auth-card slide-up">
        <div className="auth-brand">
          <div className="auth-brand-mark">FL</div>
          <span className="auth-brand-name">FounderLink</span>
        </div>
        <h1 className="auth-title">Create account</h1>
        <p className="auth-subtitle">Join the FounderLink ecosystem</p>

        <ErrorMessage message={error} />

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input
              id="reg-name"
              className="form-input"
              type="text"
              name="fullName"
              value={form.fullName}
              onChange={handleChange}
              placeholder="e.g. Rahul Sharma"
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input
              id="reg-email"
              className="form-input"
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="you@example.com"
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              id="reg-password"
              className="form-input"
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Min. 8 characters"
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">I am a...</label>
            <select
              id="reg-role"
              className="form-input"
              name="role"
              value={form.role}
              onChange={handleChange}
            >
              {ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
            </select>
          </div>
          <button
            id="reg-submit"
            type="submit"
            className="btn btn-primary w-full"
            style={{ justifyContent: 'center', marginTop: '0.5rem' }}
            disabled={status === 'loading'}
          >
            {status === 'loading' ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </AuthLayout>
  );
}
