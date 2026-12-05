import axios from 'axios';
//ruta del API para el dashboard
const BASE_URL = import.meta.env.VITE_BASE_URL + 'dashboard';

class DashboardService {
  //datos del dashboard de una fecha según el rol
  //localhost/appbalancelegalcr/apibalancelegalcr/dashboard/2026-12-05
  getDashboard(date) {
    return axios.get(BASE_URL + '/' + date);
  }
}

export default new DashboardService();
