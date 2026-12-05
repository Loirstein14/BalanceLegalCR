<?php
class RoutesController
{
    private $authMiddleware;
    private $protectedRoutes = [];

    public function __construct() {
        $this->authMiddleware = new AuthMiddleware();
        $this->registerRoutes();
        $this->routes();
    }

    private function registerRoutes() {
        //nombres de los roles iguales a la tabla roles
        $admin = 'Administrador';
        $manager = 'Encargado';
        $client = 'Cliente';
        //método controlador acción y roles el * es cualquier acción o un id
        //lo que no está aquí es público como los catálogos y el login
        $this->addProtectedRoute('POST', 'product', '*', [$admin]);
        $this->addProtectedRoute('PUT', 'product', '*', [$admin]);
        $this->addProtectedRoute('POST', 'service', '*', [$admin]);
        $this->addProtectedRoute('PUT', 'service', '*', [$admin]);
        $this->addProtectedRoute('POST', 'image', '*', [$admin]);
        $this->addProtectedRoute('GET', 'branch', 'managers', [$admin]);
        $this->addProtectedRoute('POST', 'branch', '*', [$admin]);
        $this->addProtectedRoute('PUT', 'branch', '*', [$admin]);
        //el encargado solo ve y cambia su sucursal y eso se revisa en el controlador
        $this->addProtectedRoute('GET', 'schedule', '*', [$admin, $manager]);
        $this->addProtectedRoute('POST', 'schedule', '*', [$admin, $manager]);
        $this->addProtectedRoute('PUT', 'schedule', '*', [$admin, $manager]);
        $this->addProtectedRoute('GET', 'block', '*', [$admin, $manager]);
        $this->addProtectedRoute('POST', 'block', '*', [$admin, $manager]);
        $this->addProtectedRoute('PUT', 'block', '*', [$admin, $manager]);
        //reservas el controlador filtra según el rol
        $this->addProtectedRoute('GET', 'appointment', '*', [$admin, $manager, $client]);
        $this->addProtectedRoute('GET', 'appointment', 'manager', [$manager]);
        $this->addProtectedRoute('GET', 'appointment', 'statuses', [$manager]);
        $this->addProtectedRoute('GET', 'appointment', 'availablehours', [$manager, $client]);
        $this->addProtectedRoute('GET', 'appointment', 'initialstatus', [$manager, $client]);
        $this->addProtectedRoute('GET', 'appointment', 'agenda', [$admin, $manager]);
        $this->addProtectedRoute('GET', 'appointment', 'reschedulehours', [$manager]);
        $this->addProtectedRoute('POST', 'appointment', '*', [$manager, $client]);
        $this->addProtectedRoute('PUT', 'appointment', '*', [$manager]);
        $this->addProtectedRoute('PUT', 'appointment', 'cancel', [$client]);
        //facturas las registran el encargado y el administrador
        $this->addProtectedRoute('GET', 'invoice', '*', [$admin, $manager, $client]);
        $this->addProtectedRoute('GET', 'invoice', 'header', [$admin, $manager]);
        $this->addProtectedRoute('POST', 'invoice', '*', [$admin, $manager]);
        $this->addProtectedRoute('PUT', 'invoice', '*', [$admin, $manager]);
        //el dashboard filtra la sucursal del encargado en el controlador
        $this->addProtectedRoute('GET', 'dashboard', '*', [$admin, $manager]);
        //reportes imprimibles la sucursal se filtra en el controlador
        $this->addProtectedRoute('GET', 'report', '*', [$admin, $manager]);
        //usuarios el login y el registro son públicos
        $this->addProtectedRoute('GET', 'user', '*', [$admin]);
        $this->addProtectedRoute('GET', 'user', 'allcustomer', [$admin, $manager]);
        $this->addProtectedRoute('PUT', 'user', '*', [$admin]);
        $this->addProtectedRoute('POST', 'user', 'createmanager', [$admin]);
    }

    public function routes() {
        $method = $_SERVER['REQUEST_METHOD'];
        //el preflight no trae token
        if ($method == 'OPTIONS') {
            return;
        }
        //app api controlador acción
        $path = strtolower(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH));
        $parts = array_values(array_filter(explode('/', $path)));
        $controller = $parts[2] ?? '';
        $action = $parts[3] ?? '';
        //primero la acción exacta y si no la de cualquier acción
        $route = $this->protectedRoutes["$method:$controller/$action"]
            ?? $this->protectedRoutes["$method:$controller/*"]
            ?? null;
        if ($route) {
            //si el token o el rol fallan el middleware responde y termina
            $this->authMiddleware->handle($route['requiredRole']);
        }
    }

    private function addProtectedRoute($method, $controllerName, $action, $requiredRole) {
        $this->protectedRoutes["$method:$controllerName/$action"] = [
            'controller' => $controllerName,
            'action' => $action,
            'requiredRole' => $requiredRole
        ];
    }

    public function index()
    {
        //include "routes/routes.php";
        if (isset($_SERVER['REQUEST_URI']) && !empty($_SERVER['REQUEST_URI'])) {
            //Gestion de imagenes
            if (strpos($_SERVER['REQUEST_URI'], '/uploads/') === 0) {
                $filePath = __DIR__ . $_SERVER['REQUEST_URI'];
                
                // Verificar si el archivo existe
                if (file_exists($filePath)) {
                    header('Content-Type: ' . mime_content_type($filePath));
                    readfile($filePath);
                    exit;
                } else {
                    http_response_code(404);
                    echo 'Archivo no encontrado.';
                }
            }
             //FIN Gestion de imagenes
             //Solicitud preflight
             if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
                // Terminar la solicitud de preflight
                http_response_code(200);
                exit();
            }
            $routesArray = explode("/", $_SERVER['REQUEST_URI']);
            // Eliminar elementos vacíos del array
            $routesArray = array_filter($routesArray);

            if (count($routesArray) < 3) {
                $json = array(
                    'status' => 404,
                    'result' => 'Controlador no especificado'
                );
                echo json_encode($json, http_response_code($json["status"]));
                return;
            }

            if (isset($_SERVER['REQUEST_METHOD'])) {
                $controller = $routesArray[3] ?? null;
                $action = $routesArray[4] ?? null;
                $param1 = $routesArray[5] ?? null;
                $param2 = $routesArray[6] ?? null;
                $param3 = $routesArray[7] ?? null;
                if ($controller) {
                    try {
                        if (class_exists($controller)) {
                            $response = new $controller();
                            switch ($_SERVER['REQUEST_METHOD']) {
                                case 'GET':
                                    if ($param1 && $param2 && $param3) {
                                        $response->$action($param1, $param2, $param3);
                                    } elseif ($param1 && $param2) {
                                        $response->$action($param1, $param2);
                                    } elseif ($param1 && !isset($action)) {
                                        $response->get($param1);
                                    } elseif ($param1 && isset($action)) {
                                        $response->$action($param1);
                                    } elseif (!isset($action)) {
                                        $response->index();
                                    } elseif ($action) {
                                        if (method_exists($controller, $action)) {
                                            $response->$action();
                                        } elseif (count($routesArray) == 4) {
                                            $response->get($action);
                                        } else {
                                            $json = array(
                                                'status' => 404,
                                                'result' => 'Acción no encontrada'
                                            );
                                            echo json_encode($json, http_response_code($json["status"]));
                                        }
                                    } else {
                                        // Llamar a la acción index si no hay acción ni parámetro
                                        $response->index();
                                    }
                                    break;

                                case 'POST':
                                    if ($action) {
                                        if (method_exists($controller, $action)) {
                                            $response->$action();
                                        } else {
                                            $json = array(
                                                'status' => 404,
                                                'result' => 'Acción no encontrada'
                                            );
                                            echo json_encode($json, http_response_code($json["status"]));
                                        }
                                    } else {
                                        $response->create();
                                    }
                                    break;

                                case 'PUT':
                                case 'PATCH':
                                    if ($param1) {
                                        $response->update($param1);
                                    } elseif ($action) {
                                        if (method_exists($controller, $action)) {
                                            $response->$action();
                                        } else {
                                            $json = array(
                                                'status' => 404,
                                                'result' => 'Acción no encontrada'
                                            );
                                            echo json_encode($json, http_response_code($json["status"]));
                                        }
                                    } else {
                                        $response->update();
                                    }
                                    break;

                                case 'DELETE':
                                    if ($param1) {
                                        $response->delete($param1);
                                    } elseif ($action) {
                                        if (method_exists($controller, $action)) {
                                            $response->$action();
                                        } else {
                                            $json = array(
                                                'status' => 404,
                                                'result' => 'Acción no encontrada'
                                            );
                                            echo json_encode($json, http_response_code($json["status"]));
                                        }
                                    } else {
                                        $response->delete();
                                    }
                                    break;

                                default:
                                    $json = array(
                                        'status' => 405,
                                        'result' => 'Método HTTP no permitido'
                                    );
                                    echo json_encode($json, http_response_code($json["status"]));
                                    break;
                            }
                        } else {
                            $json = array(
                                'status' => 404,
                                'result' => 'Controlador no encontrado'
                            );
                            echo json_encode($json, http_response_code($json["status"]));
                        }
                    } catch (\Throwable $th) {
                        $json = array(
                            'status' => 404,
                            'result' => $th->getMessage()
                        );
                        echo json_encode($json, http_response_code($json["status"]));
                    }
                } else {
                    $json = array(
                        'status' => 404,
                        'result' => 'Controlador o acción no especificados'
                    );
                    echo json_encode($json, http_response_code($json["status"]));
                }
            }
        }
    }
}
