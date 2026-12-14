/** Admin: list, add, edit and delete categories. */
import { useCallback, useEffect, useState } from 'react';
import { categoriesApi } from '../../api/api';
import { useToast } from '../../context/ToastContext';
import Loader from '../../components/Loader';
import EmptyState from '../../components/EmptyState';
import Modal, { ConfirmModal } from '../../components/Modal';

export default function ManageCategories() {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editing, setEditing] = useState(null); // null = closed, {} = new
  const [form, setForm] = useState({ name: '', description: '' });
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    categoriesApi
      .list()
      .then((d) => setCategories(d.categories))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  const openForm = (category = {}) => {
    setForm({ name: category.name || '', description: category.description || '' });
    setFormError('');
    setEditing(category);
  };
  const closeForm = () => !saving && setEditing(null);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setFormError('Category name is required.');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      const payload = { name: form.name.trim(), description: form.description.trim() };
      if (editing.id) await categoriesApi.update(editing.id, payload);
      else await categoriesApi.create(payload);
      toast.success(editing.id ? 'Category updated.' : 'Category created.');
      setEditing(null);
      load();
    } catch (err) {
      setFormError(err.message); // e.g. 409 "A category with this name already exists."
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await categoriesApi.remove(toDelete.id);
      toast.success(`Category "${toDelete.name}" deleted.`);
      setToDelete(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h1 className="h3 section-title mb-0">Categories</h1>
        <button type="button" className="btn btn-primary" onClick={() => openForm()}>
          <i className="bi bi-plus-lg me-1" />Add category
        </button>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}
      {loading ? (
        <Loader label="Loading categories..." />
      ) : categories.length === 0 ? (
        <EmptyState icon="bi-tags" title="No categories yet" message="Create a category to organise your products." />
      ) : (
        <div className="card">
          <div className="table-responsive">
            <table className="table table-hover mb-0">
              <thead>
                <tr><th>Name</th><th>Description</th><th>Products</th><th className="text-end">Actions</th></tr>
              </thead>
              <tbody>
                {categories.map((c) => (
                  <tr key={c.id}>
                    <td className="fw-semibold">{c.name}</td>
                    <td className="small text-muted">{c.description || '-'}</td>
                    <td><span className="badge bg-secondary">{c.product_count}</span></td>
                    <td className="text-end text-nowrap">
                      <button type="button" className="btn btn-sm btn-outline-dark me-1" onClick={() => openForm(c)} aria-label={`Edit ${c.name}`}>
                        <i className="bi bi-pencil" />
                      </button>
                      <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => setToDelete(c)} aria-label={`Delete ${c.name}`}>
                        <i className="bi bi-trash" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        show={editing !== null}
        title={editing?.id ? 'Edit category' : 'Add category'}
        onClose={closeForm}
        footer={
          <>
            <button type="button" className="btn btn-outline-dark" onClick={closeForm} disabled={saving}>Cancel</button>
            <button type="submit" form="category-form" className="btn btn-primary" disabled={saving}>
              {saving && <span className="spinner-border spinner-border-sm me-2" />}Save
            </button>
          </>
        }
      >
        {formError && <div className="alert alert-danger py-2">{formError}</div>}
        <form id="category-form" onSubmit={handleSave} noValidate>
          <div className="mb-3">
            <label className="form-label" htmlFor="c-name">Name</label>
            <input id="c-name" className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="form-label" htmlFor="c-desc">Description</label>
            <textarea id="c-desc" rows="3" className="form-control" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
        </form>
      </Modal>

      <ConfirmModal
        show={Boolean(toDelete)}
        title="Delete category"
        message={toDelete && `Delete "${toDelete.name}"? Its ${toDelete.product_count} product(s) will stay in the store without a category.`}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={handleDelete}
        onClose={() => !deleting && setToDelete(null)}
      />
    </>
  );
}
