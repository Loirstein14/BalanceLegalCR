<?php
use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception as MailException;

//envío de correos por SMTP con PHPMailer
class Mailer
{
    private $config;
    //último error de envío para el log
    public $error = '';

    public function __construct()
    {
        //los datos salen de mail.config.php que no está en git
        $file = dirname(__DIR__, 2) . '/mail.config.php';
        if (!file_exists($file)) {
            throw new Exception("Falta el archivo mail.config.php con los datos del correo");
        }
        $this->config = require $file;
    }

    //enviar un correo en html y en texto con adjuntos opcionales
    public function send($to, $toName, $subject, $html, $text, $attachments = [])
    {
        $mail = new PHPMailer(true);
        try {
            $mail->isSMTP();
            $mail->Host = $this->config['MAIL_HOST'];
            $mail->Port = $this->config['MAIL_PORT'];
            $mail->SMTPAuth = !empty($this->config['MAIL_USERNAME']);
            $mail->Username = $this->config['MAIL_USERNAME'];
            $mail->Password = $this->config['MAIL_PASSWORD'];
            if (!empty($this->config['MAIL_ENCRYPTION'])) {
                $mail->SMTPSecure = $this->config['MAIL_ENCRYPTION'];
            }
            $mail->CharSet = PHPMailer::CHARSET_UTF8;
            $mail->setFrom($this->config['MAIL_USERNAME'], $this->config['MAIL_FROM_NAME']);
            //en modo prueba se cambia el destinatario
            if (!empty($this->config['MAIL_REDIRECT_TO'])) {
                $subject = "[Prueba para $to] $subject";
                $to = $this->config['MAIL_REDIRECT_TO'];
            }
            $mail->addAddress($to, $toName);
            $mail->isHTML(true);
            $mail->Subject = $subject;
            $mail->Body = $html;
            $mail->AltBody = $text;
            //cada adjunto trae el nombre y el contenido del archivo
            foreach ($attachments as $file) {
                $mail->addStringAttachment($file['content'], $file['name'], PHPMailer::ENCODING_BASE64, $file['type']);
            }
            $mail->send();
            return true;
        } catch (MailException $e) {
            $this->error = $mail->ErrorInfo;
            return false;
        }
    }
}
