import { useEffect, useRef } from 'react';

/**
 * Custom hook to manage AbortController for API requests
 * Automatically aborts pending requests when component unmounts
 */
export function useAbortController() {
  const abortControllerRef = useRef<AbortController | null>(null);

  // Create a new AbortController
  const createController = () => {
    // Abort previous controller if it exists
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    
    // Create new controller
    abortControllerRef.current = new AbortController();
    return abortControllerRef.current;
  };

  // Get the current signal
  const getSignal = () => {
    if (!abortControllerRef.current) {
      abortControllerRef.current = new AbortController();
    }
    return abortControllerRef.current.signal;
  };

  // Abort the current request
  const abort = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      abort();
    };
  }, []);

  return {
    createController,
    getSignal,
    abort,
    signal: getSignal(),
  };
}

/**
 * Custom hook for managing multiple AbortControllers
 * Useful when you have multiple concurrent requests
 */
export function useAbortControllers() {
  const controllersRef = useRef<Map<string, AbortController>>(new Map());

  // Create a new AbortController with a key
  const createController = (key: string) => {
    // Abort previous controller with this key if it exists
    const existing = controllersRef.current.get(key);
    if (existing) {
      existing.abort();
    }
    
    // Create new controller
    const controller = new AbortController();
    controllersRef.current.set(key, controller);
    return controller;
  };

  // Get signal for a specific key
  const getSignal = (key: string) => {
    let controller = controllersRef.current.get(key);
    if (!controller) {
      controller = new AbortController();
      controllersRef.current.set(key, controller);
    }
    return controller.signal;
  };

  // Abort a specific request
  const abort = (key: string) => {
    const controller = controllersRef.current.get(key);
    if (controller) {
      controller.abort();
      controllersRef.current.delete(key);
    }
  };

  // Abort all requests
  const abortAll = () => {
    controllersRef.current.forEach((controller) => {
      controller.abort();
    });
    controllersRef.current.clear();
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      abortAll();
    };
  }, []);

  return {
    createController,
    getSignal,
    abort,
    abortAll,
  };
}

export default useAbortController;