import { useSelector } from 'react-redux';
import { selectRole } from '../store/authSlice';

export function useRole() {
  const role = useSelector(selectRole);
  return {
    role,
    isFounder:  role === 'ROLE_FOUNDER',
    isInvestor: role === 'ROLE_INVESTOR',
    isCofunder: role === 'ROLE_COFUNDER',
    isAdmin:    role === 'ROLE_ADMIN',
  };
}
