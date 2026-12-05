<?php
class ReportModel
{
    public $enlace;
    public function __construct()
    {
        $this->enlace = new MySqlConnect(); //Conectarse a la BD
    }
    //reservas de un rango de fechas con estado y sucursal opcionales
    public function appointments($from, $to, $idStatus = null, $idBranch = null)
    {
        try {
            //el rango incluye todo el día final
            $params = [$from, $to];
            $filtro = '';
            if (!empty($idStatus)) {
                $filtro .= ' AND a.status_id = ?';
                $params[] = $idStatus;
            }
            if (!empty($idBranch)) {
                $filtro .= ' AND a.branch_id = ?';
                $params[] = $idBranch;
            }
            $vSql = "SELECT a.id, a.status_id, st.name AS status, st.color_hex AS status_color,
                            a.branch_id, b.name AS branch,
                            DATE_FORMAT(a.starts_at, '" . Lang::sqlDate() . "') AS appointment_date,
                            CONCAT(DATE_FORMAT(a.starts_at, '%H:%i'), ' - ', DATE_FORMAT(a.ends_at, '%H:%i')) AS time_range,
                            CONCAT(c.first_name, ' ', c.last_name) AS client,
                            s.name AS service, p.display_name AS provider,
                            s.price
                     FROM appointments a
                     JOIN appointment_statuses st ON a.status_id = st.id
                     JOIN branches b ON a.branch_id = b.id
                     JOIN users c ON a.client_id = c.id
                     JOIN services s ON a.service_id = s.id
                     JOIN providers p ON a.provider_id = p.id
                     WHERE a.starts_at >= ? AND a.starts_at < DATE_ADD(?, INTERVAL 1 DAY)
                       $filtro
                     ORDER BY a.starts_at, a.id;";
            return $this->enlace->ExecuteSQL($vSql, $params) ?: [];
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //facturas en firme emitidas en un rango de fechas
    public function income($from, $to, $idBranch = null)
    {
        try {
            $params = [$from, $to];
            $filtro = '';
            if (!empty($idBranch)) {
                $filtro = ' AND i.branch_id = ?';
                $params[] = $idBranch;
            }
            //solo estado 2 porque la proforma y la anulada no son ingreso
            $vSql = "SELECT i.id, i.invoice_number AS number, i.appointment_id,
                            DATE_FORMAT(i.issued_at, '" . Lang::sqlDate() . "') AS invoice_date,
                            i.branch_id, b.name AS branch,
                            CONCAT(u.first_name, ' ', u.last_name) AS client,
                            CONCAT(m.first_name, ' ', m.last_name) AS issuer,
                            i.subtotal, i.tax_total, i.total
                     FROM invoices i
                     JOIN branches b ON i.branch_id = b.id
                     JOIN users u ON i.client_id = u.id
                     LEFT JOIN users m ON i.issued_by = m.id
                     WHERE i.status_id = 2
                       AND i.issued_at >= ? AND i.issued_at < DATE_ADD(?, INTERVAL 1 DAY)
                       $filtro
                     ORDER BY i.issued_at, i.id;";
            return $this->enlace->ExecuteSQL($vSql, $params) ?: [];
        } catch (Exception $e) {
            handleException($e);
        }
    }
}
