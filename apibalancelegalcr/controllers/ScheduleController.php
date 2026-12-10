<?php
//localhost/appbalancelegalcr/apibalancelegalcr/schedule
class schedule
{
    //GET listar
    public function index()
    {
        try {
            $response = new Response();
            $scheduleM = new ScheduleModel();
            //el encargado solo ve su sucursal
            $idBranch = AuthMiddleware::managerBranch();
            $result = $idBranch === null ? $scheduleM->all() : $scheduleM->getByBranch($idBranch);
            $response->toJSON($result);
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //GET obtener
    public function get($id)
    {
        try {
            $response = new Response();
            $scheduleM = new ScheduleModel();
            $result = $scheduleM->get($id);
            if (!empty($result) && !AuthMiddleware::canAccess($result->branch_id, null)) {
                $result = null;
            }
            $response->toJSON($result, Lang::get('branch.notYours'));
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //GET horarios de una sucursal
    public function getByBranch($idBranch)
    {
        try {
            $response = new Response();
            $scheduleM = new ScheduleModel();
            //el encargado solo ve su sucursal
            if (AuthMiddleware::managerBranch() !== null) {
                $idBranch = AuthMiddleware::managerBranch();
            }
            $result = $scheduleM->getByBranch($idBranch);
            $response->toJSON($result, Lang::get('schedule.empty'));
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //POST crea un horario por cada día del rango
    public function create()
    {
        try {
            $request = new Request();
            $response = new Response();
            $inputJSON = $request->getJSON();
            //el encargado solo crea en su sucursal
            if (AuthMiddleware::managerBranch() !== null) {
                $inputJSON->branch_id = AuthMiddleware::managerBranch();
            }
            $scheduleM = new ScheduleModel();
            //revisar fechas días y máximo 3 meses
            $mensaje = $scheduleM->checkRange($inputJSON);
            if ($mensaje) {
                $response->toJSON(null, $mensaje);
                return;
            }
            $dates = $scheduleM->datesInRange($inputJSON->start_date, $inputJSON->end_date, $inputJSON->weekdays);
            if (count($dates) == 0) {
                $response->toJSON(null, Lang::get('range.noDates'));
                return;
            }
            //si una fecha falla no se guarda ninguna
            $errores = [];
            foreach ($dates as $date) {
                $inputJSON->schedule_date = $date;
                $mensaje = $this->validar($inputJSON);
                if ($mensaje) {
                    $errores[] = date(Lang::phpDate(), strtotime($date)) . ": " . $mensaje;
                }
            }
            if (count($errores) > 0) {
                //solo se enseñan 3 fechas en el mensaje
                $response->toJSON(null, Lang::get('schedule.notSaved')
                    . implode(" | ", array_slice($errores, 0, 3))
                    . (count($errores) > 3 ? Lang::get('range.more', ['count' => count($errores) - 3]) : ""));
                return;
            }
            $result = [];
            foreach ($dates as $date) {
                $inputJSON->schedule_date = $date;
                $result[] = $scheduleM->create($inputJSON);
            }
            $response->toJSON($result);
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //PUT actualizar
    public function update()
    {
        try {
            $request = new Request();
            $response = new Response();
            $inputJSON = $request->getJSON();
            //el encargado solo cambia lo de su sucursal
            if (AuthMiddleware::managerBranch() !== null) {
                $actualM = new ScheduleModel();
                $actual = empty($inputJSON->id) ? null : $actualM->get($inputJSON->id);
                if (empty($actual) || $actual->branch_id != AuthMiddleware::managerBranch()) {
                    $response->toJSON(null, Lang::get('branch.notYours'));
                    return;
                }
                $inputJSON->branch_id = AuthMiddleware::managerBranch();
            }
            //se valida sin chocar consigo mismo
            $mensaje = $this->validar($inputJSON, $inputJSON->id);
            if ($mensaje) {
                $response->toJSON(null, $mensaje);
                return;
            }
            $scheduleM = new ScheduleModel();
            $result = $scheduleM->update($inputJSON);
            $response->toJSON($result);
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //reglas del horario devuelve el error o null
    private function validar($objeto, $idSchedule = 0)
    {
        $scheduleM = new ScheduleModel();
        if ($scheduleM->isPastDate($objeto->schedule_date)) {
            return Lang::get('date.past');
        }
        //las horas se pueden comparar como texto
        if ($objeto->end_time <= $objeto->start_time) {
            return Lang::get('time.endAfter');
        }
        //no puede chocar con otro horario ese día
        $choque = $scheduleM->getOverlap($objeto->branch_id, $objeto->schedule_date, $objeto->start_time, $objeto->end_time, $idSchedule);
        if ($choque) {
            return Lang::get('schedule.overlap', ['start' => $choque->start_time, 'end' => $choque->end_time]);
        }
        //el horario sí puede tener bloqueos adentro
        return null;
    }
}
