<?php
class AppointmentModel
{
    public $enlace;
    public function __construct()
    {
        $this->enlace = new MySqlConnect(); //Conectarse a la BD
    }
    //todas las reservas para el administrador
    public function all()
    {
        return $this->lista('', []);
    }
    //reservas de una sucursal para el encargado
    public function getByBranch($idBranch)
    {
        return $this->lista('AND a.branch_id = ?', [$idBranch]);
    }
    //reservas propias del cliente
    public function getByClient($idClient)
    {
        return $this->lista('AND a.client_id = ?', [$idClient]);
    }
    //misma consulta de la lista con el filtro de cada rol
    private function lista($filtro, $params)
    {
        try {
            //client_id branch_id y starts_at los ocupa react para los filtros
            $vSql = "SELECT a.id, a.starts_at, a.client_id, a.branch_id, a.status_id,
                            DATE_FORMAT(a.starts_at, '" . Lang::sqlDate() . "') AS appointment_date,
                            CONCAT(DATE_FORMAT(a.starts_at, '%H:%i'), ' - ', DATE_FORMAT(a.ends_at, '%H:%i')) AS time_range,
                            CONCAT(c.first_name, ' ', c.last_name) AS client,
                            s.name AS service,
                            st.name AS status, st.color_hex AS status_color,
                            b.name AS branch
                     FROM appointments a, users c, services s, appointment_statuses st, branches b
                     WHERE a.branch_id = b.id
                       AND a.client_id = c.id
                       AND a.service_id = s.id
                       AND a.status_id = st.id
                       $filtro
                     ORDER BY a.starts_at DESC;";
            $vResultado = $this->enlace->ExecuteSQL($vSql, $params);
            return $vResultado;
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //una reserva por id con sus preguntas y respuestas
    public function get($id)
    {
        try {
            $answerM = new AppointmentAnswerModel();
            $invoiceM = new InvoiceModel();
            //todo lo que muestra el comprobante de la reserva
            $vSql = "SELECT a.id, a.status_id, a.client_id, a.branch_id, a.service_id, a.notes,
                            DATE_FORMAT(a.starts_at, '%Y-%m-%d') AS date_value,
                            DATE_FORMAT(a.starts_at, '%H:%i') AS start_time,
                            TIMESTAMPDIFF(MINUTE, NOW(), a.starts_at) AS minutes_left,
                            s.duration_minutes, s.modality, s.price,
                            b.address AS branch_address, b.phone AS branch_phone,
                            c.phone AS client_phone, c.id_number AS client_id_number,
                            DATE_FORMAT(a.created_at, '" . Lang::sqlDate() . " %H:%i') AS created_date,
                            DATE_FORMAT(a.starts_at, '" . Lang::sqlDate() . "') AS appointment_date,
                            CONCAT(DATE_FORMAT(a.starts_at, '%H:%i'), ' - ', DATE_FORMAT(a.ends_at, '%H:%i')) AS time_range,
                            b.name AS branch,
                            s.name AS service,
                            p.display_name AS provider,
                            CONCAT(c.first_name, ' ', c.last_name) AS client,
                            c.email AS client_email,
                            st.name AS status, st.color_hex AS status_color,
                            a.cancellation_reason,
                            DATE_FORMAT(a.reminder_sent_at, '" . Lang::sqlDate() . " %H:%i') AS reminder_sent
                     FROM appointments a, branches b, services s, providers p, users c, appointment_statuses st
                     WHERE a.branch_id = b.id
                       AND a.service_id = s.id
                       AND a.provider_id = p.id
                       AND a.client_id = c.id
                       AND a.status_id = st.id
                       AND a.id = ?;";
            $vResultado = $this->enlace->ExecuteSQL($vSql, [$id]);
            if (!empty($vResultado)) {
                $vResultado = $vResultado[0];
                //preguntas y respuestas --answers
                $vResultado->answers = $answerM->getByAppointment($vResultado->id);
                //proforma o factura de la reserva con sus líneas
                $idInvoice = $invoiceM->getIdByAppointment($vResultado->id);
                $vResultado->invoice = $idInvoice ? $invoiceM->get($idInvoice) : null;
            }
            return $vResultado;
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //horas libres donde cabe el servicio completo
    //exceptId es la reserva que se reprograma para que no choque consigo misma
    public function availableHours($idBranch, $date, $idService, $exceptId = 0)
    {
        try {
            //fecha y hora de MySQL
            $vSql = "SELECT CURDATE() AS today, CURTIME() AS now_time;";
            $now = $this->enlace->ExecuteSQL($vSql)[0];
            if ($date < $now->today) {
                return [];
            }
            //duración del servicio si la sucursal lo da
            $vSql = "SELECT s.duration_minutes
                     FROM services s, branch_services bs
                     WHERE bs.service_id = s.id
                       AND bs.branch_id = ?
                       AND s.id = ?
                       AND s.is_active = 1;";
            $service = $this->enlace->ExecuteSQL($vSql, [$idBranch, $idService]);
            if (empty($service)) {
                return [];
            }
            $duration = $service[0]->duration_minutes;
            //horario de ese día
            $vSql = "SELECT start_time, end_time
                     FROM branch_schedules
                     WHERE branch_id = ? AND schedule_date = ?
                     ORDER BY start_time;";
            $schedules = $this->enlace->ExecuteSQL($vSql, [$idBranch, $date]);
            //si ese día no abre no hay horas
            if (empty($schedules)) {
                return [];
            }
            //lo ocupado ese día sin canceladas ni no asistió
            $vSql = "SELECT start_time, end_time
                     FROM schedule_blocks
                     WHERE branch_id = ? AND block_date = ?
                     UNION ALL
                     SELECT TIME(starts_at), TIME(ends_at)
                     FROM appointments
                     WHERE branch_id = ? AND DATE(starts_at) = ? AND status_id NOT IN (5, 6) AND id <> ?;";
            $busy = $this->enlace->ExecuteSQL($vSql, [$idBranch, $date, $idBranch, $date, $exceptId]);
            if (empty($busy)) {
                $busy = [];
            }

            $hours = [];
            foreach ($schedules as $schedule) {
                $start = $this->toMinutes($schedule->start_time);
                $end = $this->toMinutes($schedule->end_time);
                //una opción cada hora mientras quepa el servicio
                for ($hour = $start; $hour + $duration <= $end; $hour += 60) {
                    $free = true;
                    //si es hoy la hora tiene que ser después de ahora
                    if ($date == $now->today && $hour <= $this->toMinutes($now->now_time)) {
                        $free = false;
                    }
                    //misma regla de traslape del avance 4
                    foreach ($busy as $range) {
                        if ($hour < $this->toMinutes($range->end_time)
                            && $hour + $duration > $this->toMinutes($range->start_time)) {
                            $free = false;
                        }
                    }
                    if ($free) {
                        $hours[] = (object) [
                            'start_time' => $this->toTime($hour),
                            'end_time' => $this->toTime($hour + $duration),
                            'label' => $this->toTime($hour) . ' - ' . $this->toTime($hour + $duration),
                        ];
                    }
                }
            }
            return $hours;
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //un estado con su color
    public function getStatus($idStatus)
    {
        try {
            $vSql = "SELECT id, name, color_hex FROM appointment_statuses WHERE id = ?;";
            $vResultado = $this->enlace->ExecuteSQL($vSql, [$idStatus]);
            if (!empty($vResultado)) {
                return $vResultado[0];
            }
            return $vResultado;
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //estados que el encargado puede escoger
    public function statuses()
    {
        try {
            //reprogramada se pone sola cuando se cambia la fecha
            $vSql = "SELECT id, name, color_hex
                     FROM appointment_statuses
                     WHERE id IN (2, 7, 4, 5, 6)
                     ORDER BY FIELD(id, 2, 7, 4, 5, 6);";
            $vResultado = $this->enlace->ExecuteSQL($vSql);
            return $vResultado;
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //datos de la reserva para cambiarle el estado
    public function getForStatus($id)
    {
        try {
            //minutes_left son los minutos que faltan para la cita
            $vSql = "SELECT a.id, a.status_id, a.branch_id, a.client_id, a.service_id, st.name AS status,
                            TIMESTAMPDIFF(MINUTE, NOW(), a.starts_at) AS minutes_left
                     FROM appointments a, appointment_statuses st
                     WHERE a.status_id = st.id
                       AND a.id = ?;";
            $vResultado = $this->enlace->ExecuteSQL($vSql, [$id]);
            if (!empty($vResultado)) {
                return $vResultado[0];
            }
            return $vResultado;
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //cambiar el estado de la reserva
    public function updateStatus($id, $idStatus, $reason)
    {
        try {
            $invoiceM = new InvoiceModel();
            if ($idStatus == 5) {
                //cancelada guarda la fecha y el motivo
                $sql = "UPDATE appointments
                        SET status_id = 5, cancelled_at = NOW(), cancellation_reason = ?
                        WHERE id = ? AND status_id NOT IN (4, 5, 6);";
                $this->enlace->executeSQL_DML($sql, [$reason, $id]);
            } else {
                $sql = "UPDATE appointments
                        SET status_id = ?
                        WHERE id = ? AND status_id NOT IN (4, 5, 6);";
                $this->enlace->executeSQL_DML($sql, [$idStatus, $id]);
            }
            //si no hubo servicio la proforma se anula
            if ($idStatus == 5 || $idStatus == 6) {
                $invoiceM->cancelProforma($id);
            }
            return $this->get($id);
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //crear la cita sus respuestas y la proforma
    //booking trae la sucursal el abogado y quien la crea
    public function create($objeto, $booking, $idStatus)
    {
        try {
            $serviceM = new ServiceModel();
            $answerM = new AppointmentAnswerModel();
            $invoiceM = new InvoiceModel();
            //de aquí sale la duración y el precio para la proforma
            $service = $serviceM->get($objeto->service_id);
            //MySQL calcula la hora final con la duración
            $sql = "INSERT INTO appointments
                        (client_id, provider_id, branch_id, service_id, status_id, starts_at, ends_at, notes, created_by)
                    VALUES (?, ?, ?, ?, ?, TIMESTAMP(?, ?), DATE_ADD(TIMESTAMP(?, ?), INTERVAL ? MINUTE), ?, ?);";
            $idAppointment = $this->enlace->executeSQL_DML_last($sql, [
                $objeto->client_id,
                $booking->provider_id,
                $booking->branch_id,
                $objeto->service_id,
                $idStatus,
                $objeto->date, $objeto->start_time,
                $objeto->date, $objeto->start_time,
                $service->duration_minutes,
                empty($objeto->notes) ? null : trim($objeto->notes),
                $booking->id,
            ]);
            foreach ($objeto->answers as $answer) {
                $answerM->create($idAppointment, $answer->question_id, $answer->answer_text);
            }
            //proforma de la reserva
            $idInvoice = $invoiceM->createProforma($idAppointment, $objeto->client_id, $booking->branch_id, $service);
            //se devuelve la reserva con el id de su proforma
            $appointment = $this->get($idAppointment);
            $appointment->invoice_id = $idInvoice;
            return $appointment;
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //cambia fecha hora o servicio y queda reprogramada
    public function reschedule($objeto, $idOldService)
    {
        try {
            $serviceM = new ServiceModel();
            $invoiceM = new InvoiceModel();
            $service = $serviceM->get($objeto->service_id);
            //nueva fecha nuevo aviso por eso se limpia el recordatorio
            $sql = "UPDATE appointments
                    SET service_id = ?, starts_at = TIMESTAMP(?, ?),
                        ends_at = DATE_ADD(TIMESTAMP(?, ?), INTERVAL ? MINUTE),
                        status_id = 3, reminder_sent_at = NULL
                    WHERE id = ? AND status_id IN (1, 2, 3);";
            $this->enlace->executeSQL_DML($sql, [
                $objeto->service_id,
                $objeto->date, $objeto->start_time,
                $objeto->date, $objeto->start_time,
                $service->duration_minutes,
                $objeto->id,
            ]);
            //si cambió el servicio también cambia la proforma
            if ($objeto->service_id != $idOldService) {
                $invoiceM->changeProformaService($objeto->id, $idOldService, $objeto->service_id);
            }
            return $this->get($objeto->id);
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //cancela las reservas activas que caen en un bloqueo
    public function cancelByBlock($idBranch, $date, $start, $end, $reason)
    {
        try {
            $invoiceM = new InvoiceModel();
            //misma regla de traslape de las horas libres
            $vSql = "SELECT id FROM appointments
                     WHERE branch_id = ? AND DATE(starts_at) = ?
                       AND TIME(starts_at) < ? AND TIME(ends_at) > ?
                       AND status_id IN (1, 2, 3);";
            $rows = $this->enlace->ExecuteSQL($vSql, [$idBranch, $date, $end, $start]) ?: [];
            foreach ($rows as $row) {
                $sql = "UPDATE appointments
                        SET status_id = 5, cancelled_at = NOW(), cancellation_reason = ?
                        WHERE id = ?;";
                $this->enlace->executeSQL_DML($sql, [$reason, $row->id]);
                $invoiceM->cancelProforma($row->id);
            }
            return count($rows);
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //horarios bloqueos y citas de una sucursal en una semana
    public function agenda($idBranch, $weekStart)
    {
        try {
            $params = [$idBranch, $weekStart, $weekStart];
            //el formato con T lo lee new Date de javascript como hora local
            $vSql = "SELECT id, DATE_FORMAT(schedule_date, '%Y-%m-%d') AS date,
                            TIME_FORMAT(start_time, '%H:%i') AS start_time,
                            TIME_FORMAT(end_time, '%H:%i') AS end_time
                     FROM branch_schedules
                     WHERE branch_id = ? AND schedule_date BETWEEN ? AND DATE_ADD(?, INTERVAL 6 DAY)
                     ORDER BY schedule_date, start_time;";
            $schedules = $this->enlace->ExecuteSQL($vSql, $params);
            $vSql = "SELECT id, DATE_FORMAT(block_date, '%Y-%m-%d') AS date,
                            TIME_FORMAT(start_time, '%H:%i') AS start_time,
                            TIME_FORMAT(end_time, '%H:%i') AS end_time, reason
                     FROM schedule_blocks
                     WHERE branch_id = ? AND block_date BETWEEN ? AND DATE_ADD(?, INTERVAL 6 DAY)
                     ORDER BY block_date, start_time;";
            $blocks = $this->enlace->ExecuteSQL($vSql, $params);
            $vSql = "SELECT a.id, a.status_id,
                            DATE_FORMAT(a.starts_at, '%Y-%m-%dT%H:%i') AS starts_at,
                            DATE_FORMAT(a.ends_at, '%Y-%m-%dT%H:%i') AS ends_at,
                            CONCAT(c.first_name, ' ', c.last_name) AS client,
                            s.name AS service, st.name AS status, st.color_hex AS status_color
                     FROM appointments a, users c, services s, appointment_statuses st
                     WHERE a.client_id = c.id
                       AND a.service_id = s.id
                       AND a.status_id = st.id
                       AND a.branch_id = ?
                       AND DATE(a.starts_at) BETWEEN ? AND DATE_ADD(?, INTERVAL 6 DAY)
                     ORDER BY a.starts_at;";
            $appointments = $this->enlace->ExecuteSQL($vSql, $params);
            //si no hay filas va la lista vacía
            return (object) [
                'branch_id' => (int) $idBranch,
                'week_start' => $weekStart,
                'schedules' => $schedules ?: [],
                'blocks' => $blocks ?: [],
                'appointments' => $appointments ?: [],
            ];
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //pasa la hora a minutos para poder sumar
    private function toMinutes($time)
    {
        $parts = explode(':', $time);
        return (int) $parts[0] * 60 + (int) $parts[1];
    }
    //pasa los minutos a hora
    private function toTime($minutes)
    {
        return sprintf('%02d:%02d', intdiv($minutes, 60), $minutes % 60);
    }
}
