/** Formatting helpers used across the UI. */

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export const formatPrice = (value) => currency.format(Number(value) || 0);

export const formatDate = (value) =>
  new Date(value).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

export const formatDateTime = (value) =>
  new Date(value).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

/** "S,M,L" -> ["S", "M", "L"] */
export const parseSizes = (sizes) =>
  sizes ? sizes.split(',').map((s) => s.trim()).filter(Boolean) : [];

/** Bootstrap icon for each category name (fallback: a tag). */
export const categoryIcon = (name = '') => {
  const icons = {
    shirts: 'bi-scissors',
    pants: 'bi-rulers',
    jackets: 'bi-briefcase',
    shoes: 'bi-person-walking',
    accessories: 'bi-watch',
  };
  return icons[name.toLowerCase()] || 'bi-tag';
};
