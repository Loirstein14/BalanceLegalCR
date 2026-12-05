<?php
class appointment
{
    //estado de la reserva nueva 1 Pendiente
    private $initialStatus = 1;

    //GET reservas según el rol del usuario
    public function index()
    {
        try {
            $response = new Response();
            $appointmentM = new AppointmentModel();
            switch (AuthMiddleware::role()) {
                case 'Administrador':
                    $result = $appointmentM->all();
                    break;
                case 'Encargado':
                    $result = $appointmentM->getByBranch(AuthMiddleware::managerBranch());
                    break;
                default:
                    $result = $appointmentM->getByClient(AuthMiddleware::user()->id);
            }
            $response->toJSON($result, Lang::get('appointment.empty'));
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //GET reserva por id si el usuario la puede ver
    public function get($id)
    {
        try {
            $response = new Response();
            $appointmentM = new AppointmentModel();
            $result = $appointmentM->get($id);
            if (empty($result) || !AuthMiddleware::canAccess($result->branch_id, $result->client_id)) {
                $response->toJSON(null, Lang::get('appointment.notFound'));
                return;
            }
            $response->toJSON($result);
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //GET encargado y su sucursal
    public function manager()
    {
        try {
            $response = new Response();
            $userM = new UserModel();
            $result = $userM->getManager(AuthMiddleware::user()->id);
            $response->toJSON($result, Lang::get('manager.notFound'));
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //GET horas libres de un servicio en una fecha
    //el cliente manda la sucursal y el encargado usa la suya
    public function availableHours($date, $idService, $idBranch = null)
    {
        try {
            $response = new Response();
            //que la fecha venga bien y que exista
            $parts = explode('-', $date);
            if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date) || !checkdate($parts[1], $parts[2], $parts[0])) {
                $response->toJSON(null, Lang::get('date.invalid'));
                return;
            }
            $booking = $this->booking($idBranch);
            if (empty($booking)) {
                $response->toJSON(null, $this->bookingError());
                return;
            }
            $appointmentM = new AppointmentModel();
            $result = $appointmentM->availableHours($booking->branch_id, $date, $idService);
            $response->toJSON($result, Lang::get('appointment.noHours'));
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //GET estado inicial con su color y el impuesto para el resumen de la reserva
    public function initialStatus()
    {
        try {
            $response = new Response();
            $appointmentM = new AppointmentModel();
            $invoiceM = new InvoiceModel();
            $result = $appointmentM->getStatus($this->initialStatus);
            $result->tax_rate = $invoiceM->getTaxRate();
            $response->toJSON($result);
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //POST crear reserva con respuestas y proforma
    public function create()
    {
        try {
            $request = new Request();
            $response = new Response();
            $inputJSON = $request->getJSON();
            //el cliente solo reserva para él mismo
            if (AuthMiddleware::role() == 'Cliente') {
                $inputJSON->client_id = AuthMiddleware::user()->id;
            }
            $booking = $this->booking($inputJSON->branch_id ?? null);
            if (empty($booking)) {
                $response->toJSON(null, $this->bookingError());
                return;
            }
            //si alguna regla falla se le devuelve el mensaje
            $mensaje = $this->validar($inputJSON, $booking);
            if ($mensaje) {
                $response->toJSON(null, $mensaje);
                return;
            }
            $appointmentM = new AppointmentModel();
            $result = $appointmentM->create($inputJSON, $booking, $this->initialStatus);
            $response->toJSON($result);
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //GET estados que puede escoger el encargado
    public function statuses()
    {
        try {
            $response = new Response();
            $appointmentM = new AppointmentModel();
            $result = $appointmentM->statuses();
            $response->toJSON($result);
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //PUT cambiar el estado de la reserva
    public function update()
    {
        try {
            $request = new Request();
            $response = new Response();
            $inputJSON = $request->getJSON();
            $userM = new UserModel();
            $manager = $userM->getManager(AuthMiddleware::user()->id);
            if (empty($manager)) {
                $response->toJSON(null, Lang::get('manager.notFound'));
                return;
            }
            //si alguna regla falla se le devuelve el mensaje
            $mensaje = $this->validarEstado($inputJSON, $manager);
            if ($mensaje) {
                $response->toJSON(null, $mensaje);
                return;
            }
            $reason = isset($inputJSON->cancellation_reason) ? trim($inputJSON->cancellation_reason) : null;
            $appointmentM = new AppointmentModel();
            $result = $appointmentM->updateStatus($inputJSON->id, $inputJSON->status_id, $reason);
            $response->toJSON($result);
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //reglas del cambio de estado devuelve el error o null
    private function validarEstado($objeto, $manager)
    {
        $appointmentM = new AppointmentModel();
        if (empty($objeto->id) || empty($objeto->status_id)) {
            return Lang::get('appointment.statusMissing');
        }
        //tiene que ser de la sucursal del encargado
        $appointment = $appointmentM->getForStatus($objeto->id);
        if (empty($appointment) || $appointment->branch_id != $manager->branch_id) {
            return Lang::get('appointment.notYours');
        }
        //completada cancelada y no asistió ya no cambian
        if (in_array($appointment->status_id, [4, 5, 6])) {
            return Lang::get('appointment.final', ['status' => Lang::get('status.' . $appointment->status_id, [], $appointment->status)]);
        }
        //reprogramada no se escoge aquí porque se pone sola al cambiar la fecha
        if (!in_array($objeto->status_id, [2, 7, 4, 5, 6])) {
            return Lang::get('appointment.statusInvalid');
        }
        if ($objeto->status_id == $appointment->status_id) {
            return Lang::get('appointment.sameStatus');
        }
        //en proceso solo puede terminar como completada o no asistió
        if ($appointment->status_id == 7 && !in_array($objeto->status_id, [4, 6])) {
            return Lang::get('appointment.progressOnly');
        }
        //la atención empieza hasta 30 minutos antes de la hora
        if ($objeto->status_id == 7 && $appointment->minutes_left > 30) {
            return Lang::get('appointment.progressEarly');
        }
        //se confirma antes de que empiece
        if ($objeto->status_id == 2 && $appointment->minutes_left <= 0) {
            return Lang::get('appointment.confirmStarted');
        }
        //el encargado cancela hasta 1 hora antes
        if ($objeto->status_id == 5) {
            if ($appointment->minutes_left < 60) {
                return Lang::get('appointment.cancelWindow');
            }
            $reason = isset($objeto->cancellation_reason) ? trim($objeto->cancellation_reason) : '';
            if (strlen($reason) < 5 || strlen($reason) > 255) {
                return Lang::get('appointment.reasonLength');
            }
        }
        //completada o no asistió cuando la cita ya empezó
        if (($objeto->status_id == 4 || $objeto->status_id == 6) && $appointment->minutes_left > 0) {
            return Lang::get('appointment.completeStarted');
        }
        return null;
    }
    //GET horas libres para reprogramar sin chocar con la misma reserva
    public function rescheduleHours($id, $date, $idService)
    {
        try {
            $response = new Response();
            $appointmentM = new AppointmentModel();
            $appointment = $appointmentM->getForStatus($id);
            if (empty($appointment) || $appointment->branch_id != AuthMiddleware::managerBranch()) {
                $response->toJSON(null, Lang::get('appointment.notYours'));
                return;
            }
            $result = $appointmentM->availableHours($appointment->branch_id, $date, $idService, $appointment->id);
            $response->toJSON($result, Lang::get('appointment.noHours'));
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //PUT el encargado cambia la fecha la hora o el servicio
    public function reschedule()
    {
        try {
            $request = new Request();
            $response = new Response();
            $inputJSON = $request->getJSON();
            $appointmentM = new AppointmentModel();
            $appointment = empty($inputJSON->id) ? null : $appointmentM->getForStatus($inputJSON->id);
            //tiene que ser de la sucursal del encargado
            if (empty($appointment) || $appointment->branch_id != AuthMiddleware::managerBranch()) {
                $response->toJSON(null, Lang::get('appointment.notYours'));
                return;
            }
            $mensaje = $this->validarReprogramar($inputJSON, $appointment);
            if ($mensaje) {
                $response->toJSON(null, $mensaje);
                return;
            }
            $result = $appointmentM->reschedule($inputJSON, $appointment->service_id);
            $response->toJSON($result);
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //reglas de reprogramar devuelve el error o null
    private function validarReprogramar($objeto, $appointment)
    {
        $appointmentM = new AppointmentModel();
        //solo pendiente confirmada o reprogramada
        if (!in_array($appointment->status_id, [1, 2, 3])) {
            return Lang::get('appointment.rescheduleStatus');
        }
        //misma ventana que cancelar para el encargado
        if ($appointment->minutes_left < 60) {
            return Lang::get('appointment.rescheduleWindow');
        }
        if (empty($objeto->service_id) || empty($objeto->date) || empty($objeto->start_time)) {
            return Lang::get('appointment.missing');
        }
        $parts = explode('-', $objeto->date);
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $objeto->date) || !checkdate($parts[1], $parts[2], $parts[0])) {
            return Lang::get('date.invalid');
        }
        //la hora nueva tiene que estar libre sin contar la misma reserva
        $hours = $appointmentM->availableHours($appointment->branch_id, $objeto->date, $objeto->service_id, $appointment->id);
        $disponible = false;
        foreach ($hours as $hour) {
            if ($hour->start_time == $objeto->start_time) {
                $disponible = true;
            }
        }
        if (!$disponible) {
            return Lang::get('appointment.hourTaken');
        }
        return null;
    }
    //PUT el cliente cancela su reserva
    public function cancel()
    {
        try {
            $request = new Request();
            $response = new Response();
            $inputJSON = $request->getJSON();
            $appointmentM = new AppointmentModel();
            $appointment = empty($inputJSON->id) ? null : $appointmentM->getForStatus($inputJSON->id);
            //tiene que ser una reserva propia
            if (empty($appointment) || $appointment->client_id != AuthMiddleware::user()->id) {
                $response->toJSON(null, Lang::get('appointment.notFound'));
                return;
            }
            if (in_array($appointment->status_id, [4, 5, 6])) {
                $response->toJSON(null, Lang::get('appointment.final', ['status' => Lang::get('status.' . $appointment->status_id, [], $appointment->status)]));
                return;
            }
            //el cliente cancela hasta 24 horas antes
            if ($appointment->minutes_left < 24 * 60) {
                $response->toJSON(null, Lang::get('appointment.clientCancelWindow'));
                return;
            }
            $reason = trim($inputJSON->cancellation_reason ?? '');
            if (strlen($reason) < 5 || strlen($reason) > 255) {
                $response->toJSON(null, Lang::get('appointment.reasonLength'));
                return;
            }
            $result = $appointmentM->updateStatus($appointment->id, 5, $reason);
            $response->toJSON($result);
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //GET agenda semanal de una sucursal
    public function agenda($idBranch, $weekStart)
    {
        try {
            $response = new Response();
            $parts = explode('-', $weekStart);
            if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $weekStart) || !checkdate($parts[1], $parts[2], $parts[0])) {
                $response->toJSON(null, Lang::get('date.invalid'));
                return;
            }
            //el encargado solo ve su sucursal
            if (AuthMiddleware::role() == 'Encargado') {
                $idBranch = AuthMiddleware::managerBranch();
            }
            $appointmentM = new AppointmentModel();
            $result = $appointmentM->agenda($idBranch, $weekStart);
            $response->toJSON($result);
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //sucursal abogado y creador de la reserva según el rol
    private function booking($idBranch)
    {
        $userM = new UserModel();
        $user = AuthMiddleware::user();
        if (AuthMiddleware::role() == 'Encargado') {
            //el encargado reserva en su sucursal y él la atiende
            return $userM->getManager($user->id);
        }
        //el cliente escoge la sucursal y la atiende el encargado de esa sucursal
        $idProvider = empty($idBranch) ? null : $userM->getBranchProvider($idBranch);
        if (empty($idProvider)) {
            return null;
        }
        return (object) ['id' => $user->id, 'branch_id' => $idBranch, 'provider_id' => $idProvider];
    }
    //mensaje cuando no se pudo armar la reserva
    private function bookingError()
    {
        return AuthMiddleware::role() == 'Encargado'
            ? Lang::get('manager.notFound')
            : Lang::get('appointment.branchInvalid');
    }
    //reglas de la reserva devuelve el error o null
    private function validar($objeto, $booking)
    {
        $userM = new UserModel();
        $appointmentM = new AppointmentModel();
        $questionM = new BookingQuestionModel();
        if (empty($objeto->client_id) || empty($objeto->service_id) || empty($objeto->date) || empty($objeto->start_time)) {
            return Lang::get('appointment.missing');
        }
        //el cliente tiene que existir y estar activo
        if (empty($userM->getCustomer($objeto->client_id))) {
            return Lang::get('appointment.clientInvalid');
        }
        $parts = explode('-', $objeto->date);
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $objeto->date) || !checkdate($parts[1], $parts[2], $parts[0])) {
            return Lang::get('date.invalid');
        }
        //no se puede reservar en una fecha que ya pasó
        $scheduleM = new ScheduleModel();
        if ($scheduleM->isPastDate($objeto->date)) {
            return Lang::get('appointment.datePast');
        }
        //la hora tiene que estar en las horas libres
        $hours = $appointmentM->availableHours($booking->branch_id, $objeto->date, $objeto->service_id);
        $disponible = false;
        foreach ($hours as $hour) {
            if ($hour->start_time == $objeto->start_time) {
                $disponible = true;
            }
        }
        if (!$disponible) {
            return Lang::get('appointment.hourTaken');
        }
        //observaciones opcionales de máximo 500 caracteres
        if (isset($objeto->notes) && mb_strlen(trim($objeto->notes)) > 500) {
            return Lang::get('appointment.notesLength');
        }
        //las preguntas obligatorias tienen que venir bien
        $answers = isset($objeto->answers) && is_array($objeto->answers) ? $objeto->answers : [];
        $questions = $questionM->all();
        foreach ($questions as $question) {
            //el texto de la pregunta en el idioma del usuario
            $questionText = Lang::get('question.' . $question->id, [], $question->question_text);
            $text = '';
            foreach ($answers as $answer) {
                if ($answer->question_id == $question->id) {
                    $text = trim($answer->answer_text);
                }
            }
            if ($question->is_required && $text === '') {
                return Lang::get('appointment.answerMissing', ['question' => $questionText]);
            }
            if ($question->answer_type == 'yes_no' && $text !== '' && $text != 'Sí' && $text != 'No') {
                return Lang::get('appointment.answerYesNo', ['question' => $questionText]);
            }
            if ($question->answer_type == 'number' && $text !== '' && !ctype_digit($text)) {
                return Lang::get('appointment.answerNumber', ['question' => $questionText]);
            }
        }
        //no se aceptan respuestas de preguntas que no existen
        foreach ($answers as $answer) {
            $existe = false;
            foreach ($questions as $question) {
                if ($answer->question_id == $question->id) {
                    $existe = true;
                }
            }
            if (!$existe) {
                return Lang::get('appointment.answerUnknown');
            }
        }
        return null;
    }
}
