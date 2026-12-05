<?php
class report
{
    //GET reservas por rango de fechas y estado el 0 es todos
    public function appointments($from, $to, $idStatus = 0)
    {
        try {
            $response = new Response();
            $mensaje = $this->validarRango($from, $to);
            if (!$mensaje && !in_array((int) $idStatus, [0, 1, 2, 3, 4, 5, 6, 7])) {
                $mensaje = Lang::get('report.statusInvalid');
            }
            if ($mensaje) {
                $response->toJSON(null, $mensaje);
                return;
            }
            $reportM = new ReportModel();
            $rows = $reportM->appointments($from, $to, (int) $idStatus, $this->sucursal());
            //se manda aunque no haya filas para pintar el reporte vacío
            $response->toJSON((object) ['from' => $from, 'to' => $to, 'rows' => $rows]);
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //GET ingresos por rango de fechas solo con facturas en firme
    //el administrador puede mandar una sucursal y el 0 es todas
    public function income($from, $to, $idBranch = 0)
    {
        try {
            $response = new Response();
            $mensaje = $this->validarRango($from, $to);
            if ($mensaje) {
                $response->toJSON(null, $mensaje);
                return;
            }
            $reportM = new ReportModel();
            $rows = $reportM->income($from, $to, $this->sucursal($idBranch));
            //los totales se suman aquí para no confiar en el navegador
            $totals = (object) ['invoices' => count($rows), 'subtotal' => 0, 'tax_total' => 0, 'total' => 0];
            foreach ($rows as $row) {
                $totals->subtotal += $row->subtotal;
                $totals->tax_total += $row->tax_total;
                $totals->total += $row->total;
            }
            $totals->subtotal = round($totals->subtotal, 2);
            $totals->tax_total = round($totals->tax_total, 2);
            $totals->total = round($totals->total, 2);
            $response->toJSON((object) ['from' => $from, 'to' => $to, 'rows' => $rows, 'totals' => $totals]);
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //el encargado siempre su sucursal y el administrador la que escoja o todas
    private function sucursal($idBranch = 0)
    {
        if (AuthMiddleware::role() == 'Administrador') {
            return empty($idBranch) ? null : (int) $idBranch;
        }
        //si no tiene sucursal el -1 no trae nada
        return AuthMiddleware::managerBranch() ?: -1;
    }
    //fechas reales en orden y de máximo un año
    private function validarRango($from, $to)
    {
        foreach ([$from, $to] as $date) {
            $parts = explode('-', (string) $date);
            if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', (string) $date) || !checkdate($parts[1], $parts[2], $parts[0])) {
                return Lang::get('date.invalid');
            }
        }
        if ($to < $from) {
            return Lang::get('range.endAfter');
        }
        if ((new DateTime($from))->diff(new DateTime($to))->days > 366) {
            return Lang::get('report.rangeMax');
        }
        return null;
    }
}
