<?php
class DashboardModel
{
    public $enlace;
    public function __construct()
    {
        $this->enlace = new MySqlConnect(); //Conectarse a la BD
    }
    //filtro de sucursal para el encargado y vacío para el administrador
    private function filtroSucursal($campo, $idBranch, &$params)
    {
        if (empty($idBranch)) {
            return '';
        }
        $params[] = $idBranch;
        return "AND $campo = ?";
    }
    //números de arriba del dashboard para una fecha
    public function summary($date, $idBranch = null)
    {
        try {
            //citas del día sin contar las canceladas
            $params = [$date, $date];
            $filtro = $this->filtroSucursal('a.branch_id', $idBranch, $params);
            $vSql = "SELECT COUNT(*) AS total,
                            COALESCE(SUM(a.status_id = 4), 0) AS completed
                     FROM appointments a
                     WHERE a.starts_at >= ? AND a.starts_at < DATE_ADD(?, INTERVAL 1 DAY)
                       AND a.status_id <> 5
                       $filtro;";
            $citas = $this->enlace->ExecuteSQL($vSql, $params)[0];
            //ingresos del mes solo con facturas en firme
            $params = [$date, $date];
            $filtro = $this->filtroSucursal('i.branch_id', $idBranch, $params);
            $vSql = "SELECT COALESCE(SUM(i.total), 0) AS income, COUNT(*) AS invoices
                     FROM invoices i
                     WHERE i.status_id = 2
                       AND i.issued_at >= DATE_FORMAT(?, '%Y-%m-01')
                       AND i.issued_at < DATE_ADD(LAST_DAY(?), INTERVAL 1 DAY)
                       $filtro;";
            $ingresos = $this->enlace->ExecuteSQL($vSql, $params)[0];
            return (object) [
                'appointments' => (int) $citas->total,
                'completed' => (int) $citas->completed,
                'month_income' => $ingresos->income,
                'month_invoices' => (int) $ingresos->invoices,
            ];
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //citas de un día por estado y los estados sin citas salen en 0
    public function byStatus($date, $idBranch = null)
    {
        try {
            $params = [$date, $date];
            $filtro = $this->filtroSucursal('a.branch_id', $idBranch, $params);
            $vSql = "SELECT st.id, st.name, st.color_hex, COUNT(a.id) AS total
                     FROM appointment_statuses st
                     LEFT JOIN appointments a ON a.status_id = st.id
                          AND a.starts_at >= ? AND a.starts_at < DATE_ADD(?, INTERVAL 1 DAY)
                          $filtro
                     GROUP BY st.id, st.name, st.color_hex
                     ORDER BY st.id;";
            return $this->enlace->ExecuteSQL($vSql, $params);
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //citas de un día por sucursal sin contar las canceladas
    public function byBranch($date)
    {
        try {
            $vSql = "SELECT b.id, b.name, COUNT(a.id) AS total
                     FROM branches b
                     LEFT JOIN appointments a ON a.branch_id = b.id
                          AND a.status_id <> 5
                          AND a.starts_at >= ? AND a.starts_at < DATE_ADD(?, INTERVAL 1 DAY)
                     WHERE b.is_active = 1
                     GROUP BY b.id, b.name
                     ORDER BY b.name;";
            return $this->enlace->ExecuteSQL($vSql, [$date, $date]);
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //los 3 productos más vendidos en facturas en firme
    public function topProducts($idBranch = null)
    {
        return $this->top('product_id', 'products', $idBranch);
    }
    //los 3 servicios más vendidos en facturas en firme
    public function topServices($idBranch = null)
    {
        return $this->top('service_id', 'services', $idBranch);
    }
    //misma consulta para productos y servicios
    private function top($campo, $tabla, $idBranch)
    {
        try {
            $params = [];
            $filtro = $this->filtroSucursal('i.branch_id', $idBranch, $params);
            //campo y tabla son fijos en el código y no vienen del usuario
            $vSql = "SELECT t.id, t.name, SUM(ii.quantity) AS quantity, SUM(ii.line_total) AS total
                     FROM invoice_items ii
                     JOIN invoices i ON i.id = ii.invoice_id AND i.status_id = 2
                     JOIN $tabla t ON t.id = ii.$campo
                     WHERE 1 = 1
                       $filtro
                     GROUP BY t.id, t.name
                     ORDER BY quantity DESC, total DESC
                     LIMIT 3;";
            return $this->enlace->ExecuteSQL($vSql, $params) ?: [];
        } catch (Exception $e) {
            handleException($e);
        }
    }
}
