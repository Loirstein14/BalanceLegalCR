<?php
use Firebase\JWT\JWT;

class UserModel
{
    public $enlace;
    private $campos;
    public function __construct()
    {
        $this->enlace = new MySqlConnect(); //Conectarse a la BD
        //datos del usuario sin la contraseña
        $this->campos = "u.id, u.first_name, u.last_name, CONCAT(u.first_name, ' ', u.last_name) AS name,
                         u.email, u.id_number, u.phone, u.address,
                         DATE_FORMAT(u.birth_date, '%Y-%m-%d') AS birth_date, u.is_active,
                         u.role_id, r.name AS role, u.branch_id, b.name AS branch";
    }
    //todos los usuarios el administrador primero
    public function all()
    {
        try {
            $vSql = "SELECT $this->campos
                     FROM users u
                     JOIN roles r ON u.role_id = r.id
                     LEFT JOIN branches b ON u.branch_id = b.id
                     ORDER BY u.role_id DESC, u.first_name, u.last_name;";
            $vResultado = $this->enlace->ExecuteSQL($vSql);
            return $vResultado;
        } catch (Exception $e) {
            handleException($e);
        }
    }
    public function get($id)
    {
        try {
            $vSql = "SELECT $this->campos
                     FROM users u
                     JOIN roles r ON u.role_id = r.id
                     LEFT JOIN branches b ON u.branch_id = b.id
                     WHERE u.id = ?;";
            $vResultado = $this->enlace->ExecuteSQL($vSql, [$id]);
            if (!empty($vResultado)) {
                return $vResultado[0];
            }
            return $vResultado;
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //devuelve el token si el correo y la contraseña están bien
    public function login($objeto)
    {
        try {
            $vSql = "SELECT id, password_hash FROM users WHERE email = ? AND is_active = 1;";
            $vResultado = $this->enlace->ExecuteSQL($vSql, [$objeto->email]);
            if (empty($vResultado) || !password_verify($objeto->password, $vResultado[0]->password_hash)) {
                return false;
            }
            $usuario = $this->get($vResultado[0]->id);
            //datos básicos para saber quién es y su rol
            $data = [
                'id' => $usuario->id,
                'name' => $usuario->name,
                'email' => $usuario->email,
                'rol' => ['id' => $usuario->role_id, 'name' => $usuario->role],
                'branch_id' => $usuario->branch_id,
                'branch' => $usuario->branch,
                'iat' => time(),
                //vence en 8 horas
                'exp' => time() + 8 * 3600,
            ];
            return JWT::encode($data, Config::get('SECRET_KEY'), 'HS256');
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //el registro propio queda como cliente y el administrador crea encargados
    public function create($objeto, $idRole = 1, $idBranch = null)
    {
        try {
            $sql = "INSERT INTO users (role_id, branch_id, first_name, last_name, id_number, email, password_hash, phone, address, birth_date)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);";
            $idUser = $this->enlace->executeSQL_DML_last($sql, [
                $idRole,
                $idBranch,
                trim($objeto->first_name),
                trim($objeto->last_name),
                trim($objeto->id_number),
                strtolower(trim($objeto->email)),
                password_hash($objeto->password, PASSWORD_DEFAULT),
                empty($objeto->phone) ? null : trim($objeto->phone),
                trim($objeto->address),
                $objeto->birth_date,
            ]);
            //el encargado nuevo atiende en su sucursal
            if ($idRole == 2) {
                $this->syncProviders();
            }
            return $this->get($idUser);
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //el administrador cambia los datos el rol y la sucursal
    public function update($objeto)
    {
        try {
            //el cliente y el administrador no tienen sucursal
            $idBranch = $objeto->role_id == 2 && !empty($objeto->branch_id) ? $objeto->branch_id : null;
            $sql = "UPDATE users
                    SET role_id = ?, branch_id = ?, first_name = ?, last_name = ?, id_number = ?,
                        email = ?, phone = ?, address = ?, birth_date = ?
                    WHERE id = ?;";
            $this->enlace->executeSQL_DML($sql, [
                $objeto->role_id,
                $idBranch,
                trim($objeto->first_name),
                trim($objeto->last_name),
                trim($objeto->id_number),
                strtolower(trim($objeto->email)),
                empty($objeto->phone) ? null : trim($objeto->phone),
                trim($objeto->address),
                $objeto->birth_date,
                $objeto->id,
            ]);
            $this->syncProviders();
            return $this->get($objeto->id);
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //cada encargado con sucursal atiende como abogado de esa sucursal
    public function syncProviders()
    {
        try {
            $sql = "UPDATE providers p JOIN users u ON p.user_id = u.id
                    SET p.branch_id = u.branch_id, p.is_active = 1
                    WHERE u.role_id = 2 AND u.branch_id IS NOT NULL;";
            $this->enlace->executeSQL_DML($sql);
            //clientes y encargados sin sucursal no atienden
            $sql = "UPDATE providers p JOIN users u ON p.user_id = u.id
                    SET p.is_active = 0
                    WHERE u.role_id = 1 OR (u.role_id = 2 AND u.branch_id IS NULL);";
            $this->enlace->executeSQL_DML($sql);
            $sql = "INSERT INTO providers (user_id, branch_id, display_name)
                    SELECT u.id, u.branch_id, CONCAT(u.first_name, ' ', u.last_name)
                    FROM users u LEFT JOIN providers p ON p.user_id = u.id
                    WHERE u.role_id = 2 AND u.branch_id IS NOT NULL AND p.id IS NULL;";
            $this->enlace->executeSQL_DML($sql);
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //ver si el correo ya lo usa otra persona
    public function emailExists($email, $idExcept = 0)
    {
        try {
            $vSql = "SELECT id FROM users WHERE email = ? AND id <> ?;";
            $vResultado = $this->enlace->ExecuteSQL($vSql, [strtolower(trim($email)), $idExcept]);
            return !empty($vResultado);
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //ver si la identificación ya está registrada
    public function idNumberExists($idNumber, $idExcept = 0)
    {
        try {
            $vSql = "SELECT id FROM users WHERE id_number = ? AND id <> ?;";
            $vResultado = $this->enlace->ExecuteSQL($vSql, [trim($idNumber), $idExcept]);
            return !empty($vResultado);
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //clientes activos con nombre y correo
    public function allCustomer()
    {
        try {
            $vSql = "SELECT id, CONCAT(first_name, ' ', last_name) AS name, email
                     FROM users
                     WHERE role_id = 1 AND is_active = 1
                     ORDER BY first_name, last_name;";
            $vResultado = $this->enlace->ExecuteSQL($vSql);
            return $vResultado;
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //un cliente activo por id
    public function getCustomer($id)
    {
        try {
            $vSql = "SELECT id, CONCAT(first_name, ' ', last_name) AS name, email
                     FROM users
                     WHERE role_id = 1 AND is_active = 1 AND id = ?;";
            $vResultado = $this->enlace->ExecuteSQL($vSql, [$id]);
            if (!empty($vResultado)) {
                return $vResultado[0];
            }
            return $vResultado;
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //encargado con su sucursal y su provider
    public function getManager($idManager)
    {
        try {
            $vSql = "SELECT u.id, CONCAT(u.first_name, ' ', u.last_name) AS name,
                            u.branch_id, b.name AS branch, p.id AS provider_id
                     FROM users u, branches b, providers p
                     WHERE u.branch_id = b.id
                       AND p.user_id = u.id
                       AND u.role_id = 2
                       AND u.id = ?;";
            $vResultado = $this->enlace->ExecuteSQL($vSql, [$idManager]);
            if (!empty($vResultado)) {
                return $vResultado[0];
            }
            return $vResultado;
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //abogado que atiende las reservas que hace el cliente en esa sucursal
    public function getBranchProvider($idBranch)
    {
        try {
            $vSql = "SELECT p.id
                     FROM providers p, users u
                     WHERE p.user_id = u.id
                       AND u.role_id = 2
                       AND u.branch_id = ?
                       AND p.is_active = 1
                     ORDER BY p.id
                     LIMIT 1;";
            $vResultado = $this->enlace->ExecuteSQL($vSql, [$idBranch]);
            if (!empty($vResultado)) {
                return $vResultado[0]->id;
            }
            return null;
        } catch (Exception $e) {
            handleException($e);
        }
    }
}
