import axios from 'axios';
//ruta del API para los reportes
const BASE_URL = import.meta.env.VITE_BASE_URL + 'report';

class ReportService {
  //reservas por rango y estado el 0 es todos
  //localhost/appbalancelegalcr/apibalancelegalcr/report/appointments/2026-12-01/2026-12-31/0
  getAppointments(from, to, StatusId) {
    return axios.get(BASE_URL + '/appointments/' + from + '/' + to + '/' + (StatusId || 0));
  }
  //ingresos por rango y sucursal el 0 es todas
  getIncome(from, to, BranchId) {
    return axios.get(BASE_URL + '/income/' + from + '/' + to + '/' + (BranchId || 0));
  }
}

export default new ReportService();
