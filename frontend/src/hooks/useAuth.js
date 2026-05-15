import { useSelector } from 'react-redux';
import { selectAuth, selectIsLoggedIn } from '../store/authSlice';

export function useAuth() {
  const auth = useSelector(selectAuth);
  const isLoggedIn = useSelector(selectIsLoggedIn);
  return { ...auth, isLoggedIn };
}
