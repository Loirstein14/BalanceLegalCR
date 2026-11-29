<?php
//se copia con el nombre mail.config.php y se llenan los datos
//mail.config.php no se sube a git porque tiene la contraseña
return [
    'MAIL_HOST' => 'smtp.gmail.com',
    'MAIL_PORT' => 587,
    //tls es STARTTLS en el puerto 587
    'MAIL_ENCRYPTION' => 'tls',
    //cuenta de Gmail que envía los correos
    'MAIL_USERNAME' => 'su.correo@gmail.com',
    //contraseña de aplicación de Gmail de 16 letras
    'MAIL_PASSWORD' => 'xxxx xxxx xxxx xxxx',
    'MAIL_FROM_NAME' => 'Balance Legal CR',
    //en pruebas todos los correos llegan a esta dirección y vacío los manda al cliente
    'MAIL_REDIRECT_TO' => 'su.correo@gmail.com',
];
