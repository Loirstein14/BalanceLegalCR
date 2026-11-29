<?php
//idioma de los mensajes del API según el encabezado Accept-Language que manda React
class Lang
{
    private static $lang = null;
    private static $messages = [];

    //es o en y por defecto es
    public static function current()
    {
        if (self::$lang === null) {
            $header = $_SERVER['HTTP_ACCEPT_LANGUAGE'] ?? 'es';
            self::$lang = strtolower(substr(trim($header), 0, 2)) === 'en' ? 'en' : 'es';
        }
        return self::$lang;
    }

    //texto de una llave con sus valores entre llaves
    public static function get($key, $params = [], $default = null)
    {
        $lang = self::current();
        if (!isset(self::$messages[$lang])) {
            self::$messages[$lang] = require __DIR__ . "/../../lang/$lang.php";
        }
        $text = self::$messages[$lang][$key] ?? $default ?? $key;
        foreach ($params as $name => $value) {
            $text = str_replace('{' . $name . '}', $value, $text);
        }
        return $text;
    }

    //formato de fecha para DATE_FORMAT de MySQL
    public static function sqlDate()
    {
        return self::current() === 'en' ? '%m/%d/%Y' : '%d/%m/%Y';
    }

    //formato de fecha para date de PHP
    public static function phpDate()
    {
        return self::current() === 'en' ? 'm/d/Y' : 'd/m/Y';
    }
}
