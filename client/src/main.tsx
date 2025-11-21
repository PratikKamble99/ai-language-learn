import ReactDOM from 'react-dom/client'
import { Toaster } from 'react-hot-toast'
import SimpleApp from './SimpleApp'
import { registerServiceWorker } from './utils/serviceWorker'
import './index.css'
import './styles/globals.css'

// Register service worker for offline support (both dev and prod)
// In development, this helps test offline functionality
registerServiceWorker().then((success) => {
  if (success) {
    console.log('✅ Service Worker registered successfully');
  } else {
    console.log('❌ Service Worker registration failed');
  }
}).catch((error) => {
  console.error('Service Worker registration error:', error);
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <>
    <SimpleApp />
    <Toaster 
      position="top-right"
      toastOptions={{
        duration: 4000,
        style: {
          background: '#363636',
          color: '#fff',
        },
        success: {
          duration: 3000,
          iconTheme: {
            primary: '#22c55e',
            secondary: '#fff',
          },
        },
        error: {
          duration: 5000,
          iconTheme: {
            primary: '#ef4444',
            secondary: '#fff',
          },
        },
      }}
    />
  </>
)