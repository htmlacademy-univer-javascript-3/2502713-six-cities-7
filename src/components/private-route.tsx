import { ReactElement } from 'react';
import { useSelector } from 'react-redux';
import { Navigate } from 'react-router-dom';
import { selectAuthorizationStatus } from '../store/selectors';

type PrivateRouteProps = {
  children: ReactElement;
};

function PrivateRoute({ children }: PrivateRouteProps) {
  const status = useSelector(selectAuthorizationStatus);
  return status === 'authorized' ? children : <Navigate to='/login' replace />;
}

export default PrivateRoute;
