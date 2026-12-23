import { Link } from 'react-router-dom';
import Notepad from '../components/Notepad';
import usePageTitle from '../hooks/usePageTitle';

export default function NotFoundPage() {
  usePageTitle('Page not found');
  return (
    <main className="page-message">
      <Notepad mood="asleep" />
      <h1>This page is blank</h1>
      <p>There is nothing at this address.</p>
      <Link to="/" className="button">
        Go home
      </Link>
    </main>
  );
}
