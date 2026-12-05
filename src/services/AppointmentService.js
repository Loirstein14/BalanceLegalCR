import axios from 'axios';
//ruta del API para las reservas
const BASE_URL = import.meta.env.VITE_BASE_URL + 'appointment';

class AppointmentService {
  //reservas según el rol
  getAppointments() {
    return axios.get(BASE_URL);
  }
  //localhost/appbalancelegalcr/apibalancelegalcr/appointment/1
  getAppointmentById(AppointmentId) {
    return axios.get(BASE_URL + '/' + AppointmentId);
  }
  //encargado y su sucursal
  getManager() {
    return axios.get(BASE_URL + '/manager');
  }
  //horas libres de un servicio en una fecha y el cliente manda la sucursal
  getAvailableHours(date, ServiceId, BranchId) {
    return axios.get(BASE_URL + '/availableHours/' + date + '/' + ServiceId + (BranchId ? '/' + BranchId : ''));
  }
  //estado inicial de la reserva
  getInitialStatus() {
    return axios.get(BASE_URL + '/initialStatus');
  }
  //estados que puede escoger el encargado
  getStatuses() {
    return axios.get(BASE_URL + '/statuses');
  }
  //cambiar el estado de la reserva
  updateStatus(Appointment) {
    return axios({
      method: 'put',
      url: BASE_URL,
      data: JSON.stringify(Appointment),
    });
  }
  //el cliente cancela su reserva
  cancelAppointment(Appointment) {
    return axios({
      method: 'put',
      url: BASE_URL + '/cancel',
      data: JSON.stringify(Appointment),
    });
  }
  //horario bloqueos y citas de la semana
  getAgenda(BranchId, weekStart) {
    return axios.get(BASE_URL + '/agenda/' + BranchId + '/' + weekStart);
  }
  //horas libres para reprogramar sin contar la misma reserva
  getRescheduleHours(AppointmentId, date, ServiceId) {
    return axios.get(BASE_URL + '/rescheduleHours/' + AppointmentId + '/' + date + '/' + ServiceId);
  }
  //el encargado cambia fecha hora o servicio
  rescheduleAppointment(Appointment) {
    return axios({
      method: 'put',
      url: BASE_URL + '/reschedule',
      data: JSON.stringify(Appointment),
    });
  }
  //crear reserva con respuestas y proforma
  createAppointment(Appointment) {
    return axios.post(BASE_URL, JSON.stringify(Appointment));
  }
}

export default new AppointmentService();
