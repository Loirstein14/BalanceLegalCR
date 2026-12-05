<?php
class dashboard
{
    //GET dashboard de hoy
    public function index()
    {
        $this->get(date('Y-m-d'));
    }
    //GET dashboard de una fecha según el rol
    public function get($date)
    {
        try {
            $response = new Response();
            //la fecha tiene que ser real y en formato año-mes-día
            $parts = explode('-', (string) $date);
            if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', (string) $date) || !checkdate($parts[1], $parts[2], $parts[0])) {
                $response->toJSON(null, Lang::get('date.invalid'));
                return;
            }
            $dashboardM = new DashboardModel();
            //el encargado solo ve su sucursal y el administrador todas
            $isAdmin = AuthMiddleware::role() == 'Administrador';
            $idBranch = $isAdmin ? null : AuthMiddleware::managerBranch();
            if (!$isAdmin && empty($idBranch)) {
                $response->toJSON(null, Lang::get('manager.notFound'));
                return;
            }
            $result = (object) [
                'date' => $date,
                'summary' => $dashboardM->summary($date, $idBranch),
                'by_status' => $dashboardM->byStatus($date, $idBranch),
                'by_branch' => $isAdmin ? $dashboardM->byBranch($date) : [],
                'top_products' => $dashboardM->topProducts($idBranch),
                'top_services' => $dashboardM->topServices($idBranch),
            ];
            $response->toJSON($result);
        } catch (Exception $e) {
            handleException($e);
        }
    }
}
