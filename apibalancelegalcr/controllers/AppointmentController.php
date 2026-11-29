<?php
class appointment
{
    //encargado fijo 2 Adrián Pérez se cambia aquí y en InvoiceController
    private $idManager = 2;
    //estado de la reserva nueva 1 Pendiente
    private $initialStatus = 1;

    //GET historial de reservas del encargado
    public function index()
    {
        try {
            $response = new Response();
            $appointmentM = new AppointmentModel();
            $result = $appointmentM->getByManager($this->idManager);
            $response->toJSON($result);
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //GET reserva por id
    public function get($id)
    {
        try {
            $response = new Response();
            $appointmentM = new AppointmentModel();
            $result = $appointmentM->get($id);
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
            $result = $userM->getManager($this->idManager);
            $response->toJSON($result, Lang::get('manager.notFound'));
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //GET horas libres de un servicio en una fecha
    public function availableHours($date, $idService)
    {
        try {
            $response = new Response();
            //que la fecha venga bien y que exista
            $parts = explode('-', $date);
            if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date) || !checkdate($parts[1], $parts[2], $parts[0])) {
                $response->toJSON(null, Lang::get('date.invalid'));
                return;
            }
            //la sucursal sale del encargado
            $userM = new UserModel();
            $manager = $userM->getManager($this->idManager);
            $appointmentM = new AppointmentModel();
            $result = $appointmentM->availableHours($manager->branch_id, $date, $idService);
            $response->toJSON($result, Lang::get('appointment.noHours'));
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //GET estado inicial con su color
    public function initialStatus()
    {
        try {
            $response = new Response();
            $appointmentM = new AppointmentModel();
            $result = $appointmentM->getStatus($this->initialStatus);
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
            //la sucursal y el abogado salen del encargado
            $userM = new UserModel();
            $manager = $userM->getManager($this->idManager);
            //si alguna regla falla se le devuelve el mensaje
            $mensaje = $this->validar($inputJSON, $manager);
            if ($mensaje) {
                $response->toJSON(null, $mensaje);
                return;
            }
            $appointmentM = new AppointmentModel();
            $result = $appointmentM->create($inputJSON, $manager, $this->initialStatus);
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
            $manager = $userM->getManager($this->idManager);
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
        if (!in_array($objeto->status_id, [2, 4, 5, 6])) {
            return Lang::get('appointment.statusInvalid');
        }
        if ($objeto->status_id == $appointment->status_id) {
            return Lang::get('appointment.sameStatus');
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
    //reglas de la reserva devuelve el error o null
    private function validar($objeto, $manager)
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
        $hours = $appointmentM->availableHours($manager->branch_id, $objeto->date, $objeto->service_id);
        $disponible = false;
        foreach ($hours as $hour) {
            if ($hour->start_time == $objeto->start_time) {
                $disponible = true;
            }
        }
        if (!$disponible) {
            return Lang::get('appointment.hourTaken');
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
