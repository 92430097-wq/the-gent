/**
 * Toast notifications (small pop-up messages in the corner).
 * Usage inside any component:
 *   const toast = useToast();
 *   toast.success('Saved!');  toast.error('Something failed');  toast.info('Hello');
 */
import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const ToastContext = createContext(null);

const ICONS = {
  success: 'bi-check-circle-fill',
  error: 'bi-exclamation-octagon-fill',
  info: 'bi-info-circle-fill',
};
const TITLES = { success: 'Success', error: 'Error', info: 'Notice' };

let nextId = 1;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const show = useCallback(
    (type, message) => {
      const id = nextId++;
      setToasts((list) => [...list.slice(-3), { id, type, message }]); // keep at most 4
      setTimeout(() => dismiss(id), 4000);
    },
    [dismiss]
  );

  const api = useMemo(
    () => ({
      success: (msg) => show('success', msg),
      error: (msg) => show('error', msg),
      info: (msg) => show('info', msg),
    }),
    [show]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-container position-fixed bottom-0 end-0 p-3" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="toast show" role="alert">
            <div className="toast-header">
              <i className={`bi ${ICONS[t.type]} toast-icon-${t.type} me-2`} />
              <strong className="me-auto">{TITLES[t.type]}</strong>
              <button type="button" className="btn-close" aria-label="Close" onClick={() => dismiss(t.id)} />
            </div>
            <div className="toast-body">{t.message}</div>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
