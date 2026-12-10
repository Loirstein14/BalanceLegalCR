<?php
//localhost/appbalancelegalcr/apibalancelegalcr/block
class block
{
    //GET listar
    public function index()
    {
        try {
            $response = new Response();
            $blockM = new BlockModel();
            //el encargado solo ve su sucursal
            $idBranch = AuthMiddleware::managerBranch();
            $result = $idBranch === null ? $blockM->all() : $blockM->getByBranch($idBranch);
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
            $blockM = new BlockModel();
            $result = $blockM->get($id);
            if (!empty($result) && !AuthMiddleware::canAccess($result->branch_id, null)) {
                $result = null;
            }
            $response->toJSON($result, Lang::get('branch.notYours'));
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //GET bloqueos de una sucursal
    public function getByBranch($idBranch)
    {
        try {
            $response = new Response();
            $blockM = new BlockModel();
            //el encargado solo ve su sucursal
            if (AuthMiddleware::managerBranch() !== null) {
                $idBranch = AuthMiddleware::managerBranch();
            }
            $result = $blockM->getByBranch($idBranch);
            $response->toJSON($result, Lang::get('block.empty'));
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //POST crea un bloqueo por cada día del rango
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
            //revisar el rango igual que en horarios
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
                $inputJSON->block_date = $date;
                $mensaje = $this->validar($inputJSON);
                if ($mensaje) {
                    $errores[] = date(Lang::phpDate(), strtotime($date)) . ": " . $mensaje;
                }
            }
            if (count($errores) > 0) {
                //solo se enseñan 3 fechas en el mensaje
                $response->toJSON(null, Lang::get('block.notSaved')
                    . implode(" | ", array_slice($errores, 0, 3))
                    . (count($errores) > 3 ? Lang::get('range.more', ['count' => count($errores) - 3]) : ""));
                return;
            }
            //lo crea el usuario del token
            $inputJSON->created_by = AuthMiddleware::user()->id;
            $blockM = new BlockModel();
            $appointmentM = new AppointmentModel();
            $result = [];
            foreach ($dates as $date) {
                $inputJSON->block_date = $date;
                $block = $blockM->create($inputJSON);
                //las citas que caen en el bloqueo se cancelan
                $block->cancelled_appointments = $appointmentM->cancelByBlock($inputJSON->branch_id, $date, $inputJSON->start_time, $inputJSON->end_time, Lang::get('block.cancelReason'));
                $result[] = $block;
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
                $actualM = new BlockModel();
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
            $blockM = new BlockModel();
            $result = $blockM->update($inputJSON);
            //las citas que caen en el nuevo rango se cancelan
            $appointmentM = new AppointmentModel();
            $result->cancelled_appointments = $appointmentM->cancelByBlock($inputJSON->branch_id, $inputJSON->block_date, $inputJSON->start_time, $inputJSON->end_time, Lang::get('block.cancelReason'));
            $response->toJSON($result);
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //reglas del bloqueo devuelve el error o null
    private function validar($objeto, $idBlock = 0)
    {
        $scheduleM = new ScheduleModel();
        $blockM = new BlockModel();
        if ($scheduleM->isPastDate($objeto->block_date)) {
            return Lang::get('date.past');
        }
        if ($objeto->end_time <= $objeto->start_time) {
            return Lang::get('time.endAfter');
        }
        //no puede chocar con otro bloqueo ese día
        $choque = $blockM->getOverlap($objeto->branch_id, $objeto->block_date, $objeto->start_time, $objeto->end_time, $idBlock);
        if ($choque) {
            return Lang::get('block.overlap', ['start' => $choque->start_time, 'end' => $choque->end_time]);
        }
        //el bloqueo sí puede caer dentro del horario
        return null;
    }
}
