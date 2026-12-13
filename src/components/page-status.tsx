import type { ReactNode } from 'react';
import Header from './header';

type PageStatusProps = { children: ReactNode };

function PageStatus({ children }: PageStatusProps) {
  return (
    <div className='page page--gray'>
      <Header />
      <main className='page__main container'>{children}</main>
    </div>
  );
}

export default PageStatus;
