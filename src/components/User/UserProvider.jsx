import { jwtDecode } from 'jwt-decode';
import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import axios from 'axios';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { UserContext } from '../../context/UserContext';

//token guardado en el navegador
const readToken = () => {
  try {
    return JSON.parse(localStorage.getItem('user'));
  } catch {
    return null;
  }
};

//cada solicitud lleva el token si hay sesión
axios.interceptors.request.use((config) => {
  const token = readToken();
  if (token) {
    config.headers.Authorization = 'Bearer ' + token;
  }
  return config;
});

export default function UserProvider({ children }) {
  const { t } = useTranslation('user');
  //se lee al iniciar para que al recargar la página no se pierda la sesión
  const [user, setUser] = useState(readToken);

  const saveUser = (user) => {
    setUser(user);
    localStorage.setItem('user', JSON.stringify(user));
  };

  const clearUser = () => {
    setUser(null);
    localStorage.removeItem('user');
  };

  //datos del token o vacío si no hay sesión o ya venció
  const decodeToken = () => {
    if (!user) return {};
    try {
      const decodedToken = jwtDecode(user);
      if (decodedToken.exp * 1000 < Date.now()) return {};
      return decodedToken;
    } catch {
      return {};
    }
  };

  //requiredRoles=['Administrador','Cliente']
  const autorize = ({ requiredRoles }) => {
    const userData = decodeToken();
    return Boolean(userData.rol && requiredRoles && requiredRoles.includes(userData.rol.name));
  };

  //si el API dice que la sesión venció se cierra la sesión
  useEffect(() => {
    const interceptor = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          clearUser();
          toast.error(t('messages.sessionExpired'), { id: 'session' });
        } else if (error.response?.status === 403) {
          toast.error(t('messages.forbidden'), { id: 'forbidden' });
        }
        return Promise.reject(error);
      },
    );
    return () => axios.interceptors.response.eject(interceptor);
  }, [t]);

  return (
    <UserContext.Provider
      value={{
        user,
        saveUser,
        clearUser,
        autorize,
        decodeToken,
      }}
    >
      {children}
    </UserContext.Provider>
  );
}

UserProvider.propTypes = {
  children: PropTypes.node.isRequired,
};
