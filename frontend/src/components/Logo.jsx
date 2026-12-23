import { Link } from 'react-router-dom';
import { APP_NAME } from '../utils/app';

export default function Logo({ to = '/' }) {
  return (
    <Link to={to} className="logo">
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path
          d="M5 4 h22 a2 2 0 0 1 2 2 v14 l-9 9 H5 a2 2 0 0 1 -2 -2 V6 a2 2 0 0 1 2 -2 z"
          fill="#ffd84d"
        />
        <path d="M29 20 h-7 a2 2 0 0 0 -2 2 v7 z" fill="#c79a00" />
        <path
          d="M9 17 q3 -8 6 -2 t6 -3"
          fill="none"
          stroke="#17131f"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </svg>
      {APP_NAME}
    </Link>
  );
}
