import { useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserContext } from '../../context/UserContext';

//borra el token y vuelve al login
export function Logout() {
  const navigate = useNavigate();
  const { clearUser } = useContext(UserContext);
  useEffect(() => {
    clearUser();
    navigate('/user/login');
  }, []);
  return null;
}
