import { Outlet } from 'react-router-dom';
import { TopBar } from '../components/TopBar';

export function MinimalLayout() {
  return (
    <>
      <TopBar />
      <Outlet />
    </>
  );
}
