import React, { useCallback, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import ScrollToTopButton from './ScrollToTopButton';
import Header from './Header';
import '../styles/scss/Layout.scss';

const Layout: React.FC = () => {
  const [dataRevision, setDataRevision] = useState(0);
  const refreshPage = useCallback(() => setDataRevision(revision => revision + 1), []);
  return (
    <>
      <Header onDataUpdated={refreshPage} />
      <main className="main-content">
        <ScrollToTopButton />
        <ToastContainer />
        <Outlet key={dataRevision} />
      </main>
    </>
  );
};

export default Layout;
