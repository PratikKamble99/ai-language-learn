// Service Worker registration and management utilities

interface ServiceWorkerConfig {
  onSuccess?: (registration: ServiceWorkerRegistration) => void;
  onUpdate?: (registration: ServiceWorkerRegistration) => void;
  onOffline?: () => void;
  onOnline?: () => void;
}

class ServiceWorkerManager {
  private registration: ServiceWorkerRegistration | null = null;
  private config: ServiceWorkerConfig = {};

  constructor(config: ServiceWorkerConfig = {}) {
    this.config = config;
    this.setupEventListeners();
  }

  // Register the service worker
  async register(): Promise<boolean> {
    if (!('serviceWorker' in navigator)) {
      console.log('Service Worker not supported');
      return false;
    }

    try {
      console.log('Registering Service Worker...');
      
      this.registration = await navigator.serviceWorker.register('/sw.js', {
        scope: '/'
      });

      console.log('Service Worker registered successfully:', this.registration);

      // Handle updates
      this.registration.addEventListener('updatefound', () => {
        const newWorker = this.registration?.installing;
        
        if (newWorker) {
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              console.log('New Service Worker available');
              this.config.onUpdate?.(this.registration!);
            }
          });
        }
      });

      // Check if there's a waiting service worker
      if (this.registration.waiting) {
        this.config.onUpdate?.(this.registration);
      }

      this.config.onSuccess?.(this.registration);
      return true;

    } catch (error) {
      console.error('Service Worker registration failed:', error);
      return false;
    }
  }

  // Unregister the service worker
  async unregister(): Promise<boolean> {
    if (!this.registration) {
      return false;
    }

    try {
      const result = await this.registration.unregister();
      console.log('Service Worker unregistered:', result);
      return result;
    } catch (error) {
      console.error('Service Worker unregistration failed:', error);
      return false;
    }
  }

  // Update the service worker
  async update(): Promise<void> {
    if (!this.registration) {
      return;
    }

    try {
      await this.registration.update();
      console.log('Service Worker update check completed');
    } catch (error) {
      console.error('Service Worker update failed:', error);
    }
  }

  // Skip waiting and activate new service worker
  skipWaiting(): void {
    if (this.registration?.waiting) {
      this.registration.waiting.postMessage({ type: 'SKIP_WAITING' });
    }
  }

  // Cache specific lesson for offline use
  cacheLessonContent(lessonId: string): void {
    if (this.registration?.active) {
      this.registration.active.postMessage({
        type: 'CACHE_LESSON',
        lessonId
      });
    }
  }

  // Setup event listeners for online/offline detection
  private setupEventListeners(): void {
    window.addEventListener('online', () => {
      console.log('App is online');
      this.config.onOnline?.();
      this.syncOfflineData();
    });

    window.addEventListener('offline', () => {
      console.log('App is offline');
      this.config.onOffline?.();
    });

    // Listen for messages from service worker
    navigator.serviceWorker?.addEventListener('message', (event) => {
      console.log('Message from Service Worker:', event.data);
    });
  }

  // Sync offline data when back online
  private async syncOfflineData(): Promise<void> {
    if ('serviceWorker' in navigator && 'sync' in window.ServiceWorkerRegistration.prototype) {
      try {
        const registration = await navigator.serviceWorker.ready;
        await registration.sync.register('offline-actions-sync');
        console.log('Background sync registered');
      } catch (error) {
        console.error('Background sync registration failed:', error);
      }
    }
  }

  // Check if app is currently offline
  isOffline(): boolean {
    return !navigator.onLine;
  }

  // Get cached resources info
  async getCacheInfo(): Promise<{ name: string; size: number }[]> {
    if (!('caches' in window)) {
      return [];
    }

    try {
      const cacheNames = await caches.keys();
      const cacheInfo = [];

      for (const cacheName of cacheNames) {
        const cache = await caches.open(cacheName);
        const requests = await cache.keys();
        
        cacheInfo.push({
          name: cacheName,
          size: requests.length
        });
      }

      return cacheInfo;
    } catch (error) {
      console.error('Failed to get cache info:', error);
      return [];
    }
  }

  // Clear all caches
  async clearCaches(): Promise<boolean> {
    if (!('caches' in window)) {
      return false;
    }

    try {
      const cacheNames = await caches.keys();
      
      await Promise.all(
        cacheNames.map(cacheName => caches.delete(cacheName))
      );

      console.log('All caches cleared');
      return true;
    } catch (error) {
      console.error('Failed to clear caches:', error);
      return false;
    }
  }
}

// Offline storage utilities using IndexedDB
class OfflineStorage {
  private dbName = 'ai-language-tutor-offline';
  private version = 1;
  private db: IDBDatabase | null = null;

  async init(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // Create object stores
        if (!db.objectStoreNames.contains('lessonProgress')) {
          const progressStore = db.createObjectStore('lessonProgress', { 
            keyPath: 'id', 
            autoIncrement: true 
          });
          progressStore.createIndex('lessonId', 'lessonId', { unique: false });
          progressStore.createIndex('userId', 'userId', { unique: false });
        }

        if (!db.objectStoreNames.contains('offlineActions')) {
          db.createObjectStore('offlineActions', { 
            keyPath: 'id', 
            autoIncrement: true 
          });
        }

        if (!db.objectStoreNames.contains('cachedLessons')) {
          const lessonsStore = db.createObjectStore('cachedLessons', { 
            keyPath: 'lessonId' 
          });
          lessonsStore.createIndex('timestamp', 'timestamp', { unique: false });
        }
      };
    });
  }

  // Store lesson progress for offline sync
  async storeLessonProgress(lessonId: string, userId: string, progressData: any): Promise<void> {
    if (!this.db) await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['lessonProgress'], 'readwrite');
      const store = transaction.objectStore('lessonProgress');

      const data = {
        lessonId,
        userId,
        data: progressData,
        timestamp: Date.now(),
        synced: false
      };

      const request = store.add(data);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // Get unsynced progress data
  async getUnsyncedProgress(): Promise<any[]> {
    if (!this.db) await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['lessonProgress'], 'readonly');
      const store = transaction.objectStore('lessonProgress');
      const request = store.getAll();

      request.onsuccess = () => {
        const results = request.result.filter(item => !item.synced);
        resolve(results);
      };
      request.onerror = () => reject(request.error);
    });
  }

  // Mark progress as synced
  async markProgressSynced(id: number): Promise<void> {
    if (!this.db) await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['lessonProgress'], 'readwrite');
      const store = transaction.objectStore('lessonProgress');
      
      const getRequest = store.get(id);
      getRequest.onsuccess = () => {
        const data = getRequest.result;
        if (data) {
          data.synced = true;
          const putRequest = store.put(data);
          putRequest.onsuccess = () => resolve();
          putRequest.onerror = () => reject(putRequest.error);
        } else {
          resolve();
        }
      };
      getRequest.onerror = () => reject(getRequest.error);
    });
  }

  // Store cached lesson content
  async storeCachedLesson(lessonId: string, content: any): Promise<void> {
    if (!this.db) await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['cachedLessons'], 'readwrite');
      const store = transaction.objectStore('cachedLessons');

      const data = {
        lessonId,
        content,
        timestamp: Date.now()
      };

      const request = store.put(data);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // Get cached lesson content
  async getCachedLesson(lessonId: string): Promise<any | null> {
    if (!this.db) await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['cachedLessons'], 'readonly');
      const store = transaction.objectStore('cachedLessons');
      const request = store.get(lessonId);

      request.onsuccess = () => {
        resolve(request.result?.content || null);
      };
      request.onerror = () => reject(request.error);
    });
  }
}

// Create singleton instances
export const serviceWorkerManager = new ServiceWorkerManager({
  onSuccess: (registration) => {
    console.log('Service Worker registered successfully');
    
    // Show update notification if needed
    if (registration.waiting) {
      showUpdateNotification();
    }
  },
  onUpdate: (registration) => {
    console.log('Service Worker update available');
    showUpdateNotification();
  },
  onOffline: () => {
    console.log('App went offline');
    showOfflineNotification();
  },
  onOnline: () => {
    console.log('App came back online');
    showOnlineNotification();
  }
});

export const offlineStorage = new OfflineStorage();

// Notification functions (you can integrate with your existing notification system)
function showUpdateNotification(): void {
  // Show a notification that an update is available
  console.log('Update available - implement notification UI');
}

function showOfflineNotification(): void {
  // Show offline indicator
  console.log('Offline mode - implement offline UI indicator');
}

function showOnlineNotification(): void {
  // Show online indicator
  console.log('Back online - implement online UI indicator');
}

// Utility functions
export const isOffline = (): boolean => !navigator.onLine;

export const registerServiceWorker = async (): Promise<boolean> => {
  return await serviceWorkerManager.register();
};

export const cacheLesson = (lessonId: string): void => {
  serviceWorkerManager.cacheLessonContent(lessonId);
};

export const clearOfflineData = async (): Promise<boolean> => {
  return await serviceWorkerManager.clearCaches();
};