/**
 * Admin: list users, change roles and delete users.
 * The admin's own row has its controls disabled (the server also blocks it).
 */
import { useCallback, useEffect, useState } from 'react';
import { usersApi } from '../../api/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Loader from '../../components/Loader';
import EmptyState from '../../components/EmptyState';
import { ConfirmModal } from '../../components/Modal';
import { formatDate } from '../../utils/format';

export default function ManageUsers() {
  const { user: me } = useAuth();
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    usersApi
      .list()
      .then((d) => setUsers(d.users))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  const changeRole = async (target, role) => {
    setBusyId(target.id);
    try {
      await usersApi.changeRole(target.id, role);
      setUsers((list) => list.map((u) => (u.id === target.id ? { ...u, role } : u)));
      toast.success(`${target.name} is now ${role === 'admin' ? 'an admin' : 'a customer'}.`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await usersApi.remove(toDelete.id);
      setUsers((list) => list.filter((u) => u.id !== toDelete.id));
      toast.success(`${toDelete.name} was deleted.`);
      setToDelete(null);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <h1 className="h3 section-title">Users</h1>

      {error && <div className="alert alert-danger">{error}</div>}
      {loading ? (
        <Loader label="Loading users..." />
      ) : users.length === 0 ? (
        <EmptyState icon="bi-people" title="No users" />
      ) : (
        <div className="card">
          <div className="table-responsive">
            <table className="table table-hover mb-0">
              <thead>
                <tr><th>Name</th><th>Email</th><th>Phone</th><th>Joined</th><th>Orders</th><th>Role</th><th className="text-end">Actions</th></tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const isMe = u.id === me.id;
                  return (
                    <tr key={u.id}>
                      <td className="fw-semibold">
                        {u.name} {isMe && <span className="badge bg-warning text-dark ms-1">You</span>}
                      </td>
                      <td className="small">{u.email}</td>
                      <td className="small">{u.phone || '-'}</td>
                      <td className="small text-nowrap">{formatDate(u.created_at)}</td>
                      <td>{u.order_count}</td>
                      <td>
                        <select
                          className="form-select form-select-sm"
                          style={{ minWidth: 115 }}
                          value={u.role}
                          disabled={isMe || busyId === u.id}
                          onChange={(e) => changeRole(u, e.target.value)}
                          aria-label={`Role of ${u.name}`}
                          title={isMe ? 'You cannot change your own role' : ''}
                        >
                          <option value="customer">Customer</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td className="text-end">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          disabled={isMe}
                          onClick={() => setToDelete(u)}
                          aria-label={`Delete ${u.name}`}
                          title={isMe ? 'You cannot delete your own account' : 'Delete user'}
                        >
                          <i className="bi bi-trash" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmModal
        show={Boolean(toDelete)}
        title="Delete user"
        message={toDelete && `Delete ${toDelete.name} (${toDelete.email})? Their ${toDelete.order_count} order(s) will also be deleted.`}
        confirmLabel="Delete user"
        busy={deleting}
        onConfirm={handleDelete}
        onClose={() => !deleting && setToDelete(null)}
      />
    </>
  );
}
