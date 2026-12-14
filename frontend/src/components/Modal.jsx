/**
 * Bootstrap-styled modal controlled by React state (no Bootstrap JS needed).
 *   <Modal show={open} title="Edit" onClose={() => setOpen(false)} footer={...}>...</Modal>
 */
import { useEffect } from 'react';

export default function Modal({ show, title, onClose, children, footer, size = '' }) {
  // Close with the Escape key and stop the page behind from scrolling.
  useEffect(() => {
    if (!show) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [show, onClose]);

  if (!show) return null;

  return (
    <>
      <div className="modal-backdrop-veva" onClick={onClose} />
      <div className="modal d-block" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
        <div
          className={`modal-dialog modal-dialog-centered modal-dialog-scrollable ${size}`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">{title}</h5>
              <button type="button" className="btn-close" aria-label="Close" onClick={onClose} />
            </div>
            <div className="modal-body">{children}</div>
            {footer && <div className="modal-footer">{footer}</div>}
          </div>
        </div>
      </div>
    </>
  );
}

/** Small yes/no confirmation dialog built on Modal. */
export function ConfirmModal({ show, title = 'Are you sure?', message, confirmLabel = 'Confirm', danger = true, busy, onConfirm, onClose }) {
  return (
    <Modal
      show={show}
      title={title}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-outline-dark" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="button" className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm} disabled={busy}>
            {busy && <span className="spinner-border spinner-border-sm me-2" />}
            {confirmLabel}
          </button>
        </>
      }
    >
      <p className="mb-0">{message}</p>
    </Modal>
  );
}
