/**
 * useToast — hook to imperatively trigger toasts from screens
 *
 * Usage:
 *   const [toastRef, toast] = useToast();
 *   // In JSX: <Toast ref={toastRef} />
 *   // Call:   toast.success('Saved!') / toast.error('Failed')
 */

import { useRef } from 'react';
import { ToastRef } from '@/components/ui/Toast';

export function useToast() {
  const ref = useRef<ToastRef>(null);

  const api = {
    show: (message: string, type: 'success' | 'error' | 'warning' | 'info' = 'info', duration = 3000) => {
      ref.current?.show({ message, type, duration });
    },
    success: (message: string) => ref.current?.show({ message, type: 'success' }),
    error: (message: string) => ref.current?.show({ message, type: 'error' }),
    warning: (message: string) => ref.current?.show({ message, type: 'warning' }),
    info: (message: string) => ref.current?.show({ message, type: 'info' }),
  };

  return [ref, api] as const;
}
