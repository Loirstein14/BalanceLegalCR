import { useContext } from 'react';
import PropTypes from 'prop-types';
import { useLocation, Navigate, Outlet } from 'react-router-dom';
import { UserContext } from '../../context/UserContext';

Auth.propTypes = {
  requiredRoles: PropTypes.array.isRequired,
};
//deja pasar a las rutas hijas solo si el rol está permitido
export function Auth({ requiredRoles }) {
  const location = useLocation();
  const { decodeToken, autorize } = useContext(UserContext);
  //sin sesión va al login y con otro rol a no autorizado
  if (!decodeToken().rol) {
    return <Navigate to="/user/login" state={{ from: location }} replace />;
  }
  if (!autorize({ requiredRoles })) {
    return <Navigate to="/unauthorized" state={{ from: location }} replace />;
  }
  return <Outlet />;
}
