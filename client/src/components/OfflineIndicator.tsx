import { useState, useEffect } from 'react';
import { Wifi, WifiOff, Download, RefreshCw } from 'lucide-react';

interface OfflineIndicatorProps {
  className?: string;
}

const OfflineIndicator = ({ className = '' }: OfflineIndicatorProps) => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [showDetails, setShowDetails] = useState(false);
  const [syncInProgress, setSyncInProgress] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      // Auto-sync when coming back online
      handleSync();
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleSync = async () => {
    if (!isOnline) return;

    setSyncInProgress(true);
    
    try {
      // Trigger background sync if supported
      if ('serviceWorker' in navigator && 'sync' in window.ServiceWorkerRegistration.prototype) {
        const registration = await navigator.serviceWorker.ready;
        await registration.sync.register('lesson-progress-sync');
      }
      
      // Wait a bit to show sync animation
      setTimeout(() => {
        setSyncInProgress(false);
      }, 2000);
    } catch (error) {
      console.error('Sync failed:', error);
      setSyncInProgress(false);
    }
  };

  if (isOnline && !syncInProgress) {
    return null; // Don't show anything when online and not syncing
  }

  return (
    <div className={`fixed top-4 right-4 z-50 ${className}`}>
      <div 
        className={`flex items-center space-x-2 px-4 py-2 rounded-lg shadow-lg cursor-pointer transition-all duration-300 ${
          isOnline 
            ? 'bg-green-500 text-white' 
            : 'bg-red-500 text-white'
        }`}
        onClick={() => setShowDetails(!showDetails)}
      >
        {syncInProgress ? (
          <RefreshCw className="w-4 h-4 animate-spin" />
        ) : isOnline ? (
          <Wifi className="w-4 h-4" />
        ) : (
          <WifiOff className="w-4 h-4" />
        )}
        
        <span className="text-sm font-medium">
          {syncInProgress ? 'Syncing...' : isOnline ? 'Online' : 'Offline'}
        </span>
      </div>

      {/* Detailed offline info */}
      {showDetails && !isOnline && (
        <div className="absolute top-full right-0 mt-2 w-80 bg-white rounded-lg shadow-xl border p-4 text-gray-800">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-gray-900">Offline Mode</h3>
            <button 
              onClick={() => setShowDetails(false)}
              className="text-gray-400 hover:text-gray-600"
            >
              ✕
            </button>
          </div>
          
          <div className="space-y-3">
            <div className="flex items-start space-x-2">
              <Download className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-gray-700">Available Offline:</p>
                <ul className="text-xs text-gray-600 mt-1 space-y-1">
                  <li>• Previously viewed lessons</li>
                  <li>• Completed exercises</li>
                  <li>• Learning progress</li>
                  <li>• Vocabulary reviews</li>
                </ul>
              </div>
            </div>
            
            <div className="bg-yellow-50 border border-yellow-200 rounded p-2">
              <p className="text-xs text-yellow-800">
                <strong>Note:</strong> Your progress will be saved locally and synced when you're back online.
              </p>
            </div>
            
            <button 
              onClick={() => window.location.reload()}
              className="w-full bg-blue-500 text-white text-sm py-2 px-3 rounded hover:bg-blue-600 transition-colors"
            >
              Check Connection
            </button>
          </div>
        </div>
      )}

      {/* Sync success notification */}
      {syncInProgress && (
        <div className="absolute top-full right-0 mt-2 w-64 bg-white rounded-lg shadow-xl border p-3 text-gray-800">
          <div className="flex items-center space-x-2">
            <RefreshCw className="w-4 h-4 text-blue-500 animate-spin" />
            <span className="text-sm">Syncing offline progress...</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default OfflineIndicator;