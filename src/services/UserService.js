import axios from 'axios';
//ruta del API para los usuarios
const BASE_URL = import.meta.env.VITE_BASE_URL + 'user';

class UserService {
  //clientes con nombre y correo
  getCustomers() {
    return axios.get(BASE_URL + '/allCustomer');
  }
  //devuelve el token si el correo y la contraseña están bien
  loginUser(User) {
    return axios.post(BASE_URL + '/login', JSON.stringify(User));
  }
  //registro propio como cliente
  createUser(User) {
    return axios.post(BASE_URL, JSON.stringify(User));
  }
  //todos los usuarios para el administrador
  getUsers() {
    return axios.get(BASE_URL);
  }
  //el administrador crea un encargado
  createManager(User) {
    return axios.post(BASE_URL + '/createManager', JSON.stringify(User));
  }
  //cambiar los datos el rol y la sucursal
  updateUser(User) {
    return axios({
      method: 'put',
      url: BASE_URL,
      data: JSON.stringify(User),
    });
  }
}

export default new UserService();
