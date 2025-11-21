import { useSelector } from 'react-redux';
import { RootState } from '@/store';

const AuthDebug = () => {
  const { user, token, isLoading, error } = useSelector((state: RootState) => state.auth);

  if (import.meta.env.MODE !== 'development') {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 bg-gray-800 text-white p-4 rounded-lg text-xs max-w-xs">
      <h4 className="font-bold mb-2">Auth Debug</h4>
      <div className="space-y-1">
        <div>Loading: {isLoading ? '✅' : '❌'}</div>
        <div>User: {user ? '✅ ' + user.name : '❌'}</div>
        <div>Token: {token ? '✅' : '❌'}</div>
        <div>Error: {error || 'None'}</div>
      </div>
    </div>
  );
};

export default AuthDebug;