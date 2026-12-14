import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState';

export default function NotFound() {
  return (
    <div className="container py-5 page-fade">
      <EmptyState icon="bi-signpost-split" title="Page not found" message="The page you are looking for doesn't exist.">
        <Link to="/" className="btn btn-primary">Back to home</Link>
      </EmptyState>
    </div>
  );
}
