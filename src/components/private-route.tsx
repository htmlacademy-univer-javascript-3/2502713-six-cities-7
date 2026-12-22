import type { ReactElement } from 'react';
import { Navigate } from 'react-router-dom';
import { AppRoute } from '../routes';
import { AuthorizationStatus } from '../types/auth';
import { useAppSelector } from '../store/hooks';
import { selectAuthorizationStatus } from '../store/selectors';

type PrivateRouteProps = {
  children: ReactElement;
};

function PrivateRoute({ children }: PrivateRouteProps) {
  const status = useAppSelector(selectAuthorizationStatus);
  return status === AuthorizationStatus.Authorized ? children : <Navigate to={AppRoute.Login} replace />;
}

export default PrivateRoute;
