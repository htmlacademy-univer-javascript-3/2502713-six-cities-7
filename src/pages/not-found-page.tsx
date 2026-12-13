import { Link } from 'react-router-dom';
import PageStatus from '../components/page-status';
import { AppRoute } from '../routes';

function NotFoundPage() {
  return (
    <PageStatus>
      <h1>404 Not Found</h1>
      <p>Такой страницы не существует.</p>
      <Link to={AppRoute.Main}>На главную</Link>
    </PageStatus>
  );
}

export default NotFoundPage;
