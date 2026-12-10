<?php
use Firebase\JWT\ExpiredException;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;

class AuthMiddleware
{
    //usuario del token para que lo usen los controladores
    private static $user = null;

    //revisa el token y que el rol esté en $requiredRoles
    public function handle($requiredRoles)
    {
        $token = $this->getTokenFromHeader();
        if (!$token) {
            return $this->errorResponse(401, Lang::get('auth.noToken'));
        }
        $decodedToken = $this->verifyToken($token);
        if (!$decodedToken) {
            return $this->errorResponse(401, Lang::get('auth.invalidToken'));
        }
        if (!$this->checkRole($decodedToken->rol->name, $requiredRoles)) {
            return $this->errorResponse(403, Lang::get('auth.forbidden'));
        }
        self::$user = $decodedToken;
        return true;
    }

    //usuario que hizo la solicitud
    public static function user()
    {
        return self::$user;
    }

    //nombre del rol del usuario
    public static function role()
    {
        return self::$user ? self::$user->rol->name : null;
    }

    //sucursal actual del encargado en la BD o null si no es encargado
    public static function managerBranch()
    {
        if (self::role() != 'Encargado') {
            return null;
        }
        //se lee de la BD por si el administrador lo cambió de sucursal
        $userM = new UserModel();
        $usuario = $userM->get(self::$user->id);
        return empty($usuario) || empty($usuario->branch_id) ? 0 : $usuario->branch_id;
    }

    //si el usuario puede ver un registro de esa sucursal y ese cliente
    public static function canAccess($idBranch, $idClient)
    {
        switch (self::role()) {
            case 'Administrador':
                return true;
            case 'Encargado':
                return $idBranch == self::managerBranch();
            case 'Cliente':
                return $idClient == self::$user->id;
        }
        return false;
    }

    //el token viene como Bearer en el encabezado Authorization
    private function getTokenFromHeader()
    {
        $headers = function_exists('apache_request_headers') ? apache_request_headers() : [];
        //en el hosting llega por la regla del .htaccess y a veces con el prefijo REDIRECT_
        $authHeader = $headers['Authorization'] ?? $headers['authorization']
            ?? $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
        if ($authHeader && strpos($authHeader, 'Bearer ') === 0) {
            return str_replace('Bearer ', '', $authHeader);
        }
        return null;
    }

    //decodifica el token con la llave secreta
    private function verifyToken($token)
    {
        try {
            return JWT::decode($token, new Key(Config::get('SECRET_KEY'), 'HS256'));
        } catch (ExpiredException $e) {
            //el token ya venció
            return false;
        } catch (Exception $e) {
            //el token no es válido
            return false;
        }
    }

    private function checkRole($userRole, $requiredRoles)
    {
        return in_array($userRole, $requiredRoles);
    }

    //responde el error y detiene la solicitud
    private function errorResponse($statusCode, $message)
    {
        http_response_code($statusCode);
        echo json_encode(['status' => $statusCode, 'result' => $message]);
        exit;
    }
}
