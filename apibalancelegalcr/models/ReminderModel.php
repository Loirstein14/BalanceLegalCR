<?php
class ReminderModel
{
    public $enlace;
    public function __construct()
    {
        $this->enlace = new MySqlConnect(); //Conectarse a la BD
    }
    //citas de mañana sin recordatorio que no están canceladas
    public function pending()
    {
        try {
            //estados 1 Pendiente 2 Confirmada y 3 Reprogramada
            $vSql = "SELECT a.id,
                            DATE_FORMAT(a.starts_at, '%d/%m/%Y') AS appointment_date,
                            CONCAT(DATE_FORMAT(a.starts_at, '%H:%i'), ' - ', DATE_FORMAT(a.ends_at, '%H:%i')) AS time_range,
                            s.name AS service,
                            b.name AS branch, b.address AS branch_address, b.phone AS branch_phone,
                            CONCAT(c.first_name, ' ', c.last_name) AS client,
                            c.email AS client_email
                     FROM appointments a, services s, branches b, users c
                     WHERE a.service_id = s.id
                       AND a.branch_id = b.id
                       AND a.client_id = c.id
                       AND DATE(a.starts_at) = CURDATE() + INTERVAL 1 DAY
                       AND a.status_id IN (1, 2, 3)
                       AND a.reminder_sent_at IS NULL
                     ORDER BY a.starts_at;";
            $vResultado = $this->enlace->ExecuteSQL($vSql);
            return $vResultado ?: [];
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //marcar la cita como notificada
    public function markSent($id)
    {
        try {
            $sql = "UPDATE appointments SET reminder_sent_at = NOW() WHERE id = ? AND reminder_sent_at IS NULL;";
            return $this->enlace->executeSQL_DML($sql, [$id]);
        } catch (Exception $e) {
            handleException($e);
        }
    }
}
