<?php
//tarea programada que envía el recordatorio de las citas de mañana
//la corre el Programador de tareas de Windows con send_reminders.bat

//solo se puede correr desde la consola y no desde el navegador
if (php_sapi_name() !== 'cli') {
    http_response_code(403);
    exit('Esta tarea solo se ejecuta desde la consola');
}
//hora de Costa Rica para el log
date_default_timezone_set('America/Costa_Rica');
//se trabaja desde la carpeta del API
chdir(dirname(__DIR__));
require_once 'vendor/autoload.php';
require_once 'controllers/core/Config.php';
require_once 'controllers/core/HandleException.php';
//en consola los avisos de PHP no cortan la tarea
restore_error_handler();
require_once 'controllers/core/Logger.php';
require_once 'controllers/core/MySqlConnect.php';
require_once 'controllers/core/Mailer.php';
require_once 'models/ReminderModel.php';

//escribe una línea con la fecha y la hora
function logLine($text)
{
    echo '[' . date('d/m/Y H:i:s') . '] ' . $text . PHP_EOL;
}

//arma el correo del recordatorio en html
function reminderHtml($cita)
{
    $phone = $cita->branch_phone ? "<p>Si no puede asistir llame a la sucursal al {$cita->branch_phone}</p>" : '';
    return "
    <div style='font-family:Arial,sans-serif;max-width:560px;margin:auto;border:1px solid #ddd'>
      <div style='background:#1A3D6E;color:#fff;padding:16px 24px'>
        <h2 style='margin:0'>Balance Legal CR</h2>
        <p style='margin:4px 0 0'>Recordatorio de su cita</p>
      </div>
      <div style='padding:24px;color:#222'>
        <p>Hola {$cita->client}</p>
        <p>Le recordamos que mañana tiene una cita con nosotros</p>
        <table style='border-collapse:collapse'>
          <tr><td style='padding:4px 16px 4px 0'><b>Servicio</b></td><td>{$cita->service}</td></tr>
          <tr><td style='padding:4px 16px 4px 0'><b>Fecha</b></td><td>{$cita->appointment_date}</td></tr>
          <tr><td style='padding:4px 16px 4px 0'><b>Hora</b></td><td>{$cita->time_range}</td></tr>
          <tr><td style='padding:4px 16px 4px 0'><b>Sucursal</b></td><td>{$cita->branch}</td></tr>
          <tr><td style='padding:4px 16px 4px 0'><b>Dirección</b></td><td>{$cita->branch_address}</td></tr>
        </table>
        $phone
        <p style='color:#666;font-size:12px'>Reserva #{$cita->id} · Este correo se envió de forma automática</p>
      </div>
    </div>";
}

//el mismo correo en texto plano
function reminderText($cita)
{
    return "Hola {$cita->client}\n"
        . "Le recordamos que mañana tiene una cita en Balance Legal CR\n"
        . "Servicio: {$cita->service}\nFecha: {$cita->appointment_date}\nHora: {$cita->time_range}\n"
        . "Sucursal: {$cita->branch} - {$cita->branch_address}\nReserva #{$cita->id}";
}

logLine('Inicio de la tarea de recordatorios');
$reminderM = new ReminderModel();
$mailer = new Mailer();
$citas = $reminderM->pending();
$enviados = 0;
$errores = 0;
foreach ($citas as $cita) {
    $subject = "Recordatorio de su cita del {$cita->appointment_date}";
    if ($mailer->send($cita->client_email, $cita->client, $subject, reminderHtml($cita), reminderText($cita))) {
        //solo se marca si el correo salió y si falla se intenta en la próxima corrida
        $reminderM->markSent($cita->id);
        $enviados++;
        logLine("Reserva #{$cita->id} recordatorio enviado a {$cita->client_email}");
    } else {
        $errores++;
        logLine("Reserva #{$cita->id} no se pudo enviar a {$cita->client_email} {$mailer->error}");
    }
}
logLine('Fin citas revisadas ' . count($citas) . " enviadas $enviados con error $errores");
