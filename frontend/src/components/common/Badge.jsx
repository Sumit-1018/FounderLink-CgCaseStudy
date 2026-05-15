const VARIANTS = {
  PENDING:   'badge-warning',
  APPROVED:  'badge-success',
  REJECTED:  'badge-danger',
  COMPLETED: 'badge-info',
  ACTIVE:    'badge-success',
  INACTIVE:  'badge-muted',
  SEED:      'badge-accent',
  SERIES_A:  'badge-accent',
  SERIES_B:  'badge-accent',
  PRE_SEED:  'badge-muted',
  ROLE_FOUNDER:  'badge-accent',
  ROLE_INVESTOR: 'badge-info',
  ROLE_COFUNDER: 'badge-success',
  ROLE_ADMIN:    'badge-danger',
};

export default function Badge({ label, variant }) {
  const cls = variant || VARIANTS[label] || 'badge-muted';
  return <span className={`badge ${cls}`}>{label?.replace('ROLE_', '')}</span>;
}
