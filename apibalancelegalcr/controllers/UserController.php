<?php
//localhost/appbalancelegalcr/apibalancelegalcr/user
class user
{
    //GET todos los usuarios para el administrador
    public function index()
    {
        try {
            $response = new Response();
            $userM = new UserModel();
            $result = $userM->all();
            $response->toJSON($result);
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //GET usuario por id
    public function get($id)
    {
        try {
            $response = new Response();
            $userM = new UserModel();
            $result = $userM->get($id);
            $response->toJSON($result, Lang::get('user.notFound'));
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //POST login devuelve el token
    public function login()
    {
        try {
            $request = new Request();
            $response = new Response();
            $inputJSON = $request->getJSON();
            if (empty($inputJSON->email) || empty($inputJSON->password)) {
                $response->toJSON(null, Lang::get('user.loginMissing'));
                return;
            }
            $userM = new UserModel();
            $result = $userM->login($inputJSON);
            $response->toJSON($result, Lang::get('user.loginInvalid'));
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //POST registro de un cliente nuevo
    public function create()
    {
        try {
            $request = new Request();
            $response = new Response();
            $inputJSON = $request->getJSON();
            $mensaje = $this->validar($inputJSON, 0, true);
            if ($mensaje) {
                $response->toJSON(null, $mensaje);
                return;
            }
            $userM = new UserModel();
            //el registro propio siempre queda como cliente
            $result = $userM->create($inputJSON, 1, null);
            $response->toJSON($result);
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //POST el administrador crea un encargado
    public function createManager()
    {
        try {
            $request = new Request();
            $response = new Response();
            $inputJSON = $request->getJSON();
            $mensaje = $this->validar($inputJSON, 0, true) ?? $this->validarSucursal($inputJSON);
            if ($mensaje) {
                $response->toJSON(null, $mensaje);
                return;
            }
            $userM = new UserModel();
            $result = $userM->create($inputJSON, 2, empty($inputJSON->branch_id) ? null : $inputJSON->branch_id);
            $response->toJSON($result);
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //PUT el administrador cambia los datos el rol y la sucursal
    public function update()
    {
        try {
            $request = new Request();
            $response = new Response();
            $inputJSON = $request->getJSON();
            $userM = new UserModel();
            $usuario = empty($inputJSON->id) ? null : $userM->get($inputJSON->id);
            if (empty($usuario)) {
                $response->toJSON(null, Lang::get('user.notFound'));
                return;
            }
            $mensaje = $this->validar($inputJSON, $usuario->id, false);
            if ($mensaje) {
                $response->toJSON(null, $mensaje);
                return;
            }
            if ($usuario->role_id == 3) {
                //solo hay un administrador y no se le cambia el rol
                if (isset($inputJSON->role_id) && $inputJSON->role_id != 3) {
                    $response->toJSON(null, Lang::get('user.adminFixed'));
                    return;
                }
                $inputJSON->role_id = 3;
            } elseif (!isset($inputJSON->role_id) || !in_array($inputJSON->role_id, [1, 2])) {
                $response->toJSON(null, Lang::get('user.roleInvalid'));
                return;
            }
            $mensaje = $this->validarSucursal($inputJSON);
            if ($mensaje) {
                $response->toJSON(null, $mensaje);
                return;
            }
            $result = $userM->update($inputJSON);
            $response->toJSON($result);
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //GET clientes para reservas y facturas
    public function allCustomer()
    {
        try {
            $response = new Response();
            $userM = new UserModel();
            $result = $userM->allCustomer();
            $response->toJSON($result);
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //reglas de los datos del usuario devuelve el error o null
    //idExcept es el usuario que se edita para no chocar con su propio correo
    private function validar($objeto, $idExcept, $conPassword)
    {
        $userM = new UserModel();
        $firstName = trim($objeto->first_name ?? '');
        $lastName = trim($objeto->last_name ?? '');
        $idNumber = trim($objeto->id_number ?? '');
        $email = trim($objeto->email ?? '');
        $phone = trim($objeto->phone ?? '');
        $address = trim($objeto->address ?? '');
        $birthDate = trim($objeto->birth_date ?? '');
        $password = $objeto->password ?? '';
        if ($firstName === '' || $lastName === '' || $idNumber === '' || $email === '' || $address === '' || $birthDate === '' || ($conPassword && $password === '')) {
            return Lang::get('user.missing');
        }
        if (mb_strlen($firstName) > 60 || mb_strlen($lastName) > 80) {
            return Lang::get('user.nameLength');
        }
        //cédula o pasaporte con letras números y guiones
        if (!preg_match('/^[A-Za-z0-9-]{9,20}$/', $idNumber)) {
            return Lang::get('user.idNumberInvalid');
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return Lang::get('user.emailInvalid');
        }
        if ($phone !== '' && !preg_match('/^[0-9 +-]{8,20}$/', $phone)) {
            return Lang::get('user.phoneInvalid');
        }
        if (mb_strlen($address) < 5 || mb_strlen($address) > 255) {
            return Lang::get('user.addressInvalid');
        }
        //fecha real en formato año mes día
        $fecha = DateTime::createFromFormat('!Y-m-d', $birthDate);
        if (!$fecha || $fecha->format('Y-m-d') !== $birthDate || $fecha > new DateTime('today')) {
            return Lang::get('user.birthDateInvalid');
        }
        //solo personas mayores de edad
        if ($fecha->diff(new DateTime('today'))->y < 18) {
            return Lang::get('user.underage');
        }
        //mínimo 8 con letras y números
        if ($conPassword && (strlen($password) < 8 || !preg_match('/[A-Za-z]/', $password) || !preg_match('/\d/', $password))) {
            return Lang::get('user.passwordWeak');
        }
        if ($userM->emailExists($email, $idExcept)) {
            return Lang::get('user.emailTaken');
        }
        if ($userM->idNumberExists($idNumber, $idExcept)) {
            return Lang::get('user.idNumberTaken');
        }
        return null;
    }
    //el encargado puede quedar sin sucursal y luego se asigna
    private function validarSucursal($objeto)
    {
        $branchM = new BranchModel();
        if (!empty($objeto->branch_id) && empty($branchM->get($objeto->branch_id))) {
            return Lang::get('user.branchInvalid');
        }
        return null;
    }
}
