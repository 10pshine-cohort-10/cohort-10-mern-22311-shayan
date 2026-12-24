import { useEffect } from 'react';
import { APP_NAME } from '../utils/app';

// The text on the browser tab, and the file name when a note is saved as PDF
export default function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} - ${APP_NAME}` : APP_NAME;
  }, [title]);
}
