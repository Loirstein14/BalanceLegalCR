<?php
// Composer autoloader
require_once 'vendor/autoload.php';
//hora de Costa Rica aunque el servidor del hosting esté en otra zona
date_default_timezone_set('America/Costa_Rica');
/*Encabezada de las solicitudes*/
/*CORS*/
header("Access-Control-Allow-Origin: * ");
//Authorization se tiene que nombrar aparte porque el * no lo incluye
header("Access-Control-Allow-Headers: Content-Type, Authorization, Accept-Language");
header("Access-Control-Allow-Methods: *");
header('Content-Type: application/json');

/*--- Requerimientos Clases o librerías*/
require_once "controllers/core/Config.php";
require_once "controllers/core/HandleException.php";
require_once "controllers/core/Logger.php";
require_once "controllers/core/MySqlConnect.php";
require_once "controllers/core/Request.php";
require_once "controllers/core/Response.php";
require_once "controllers/core/Lang.php";
require_once "controllers/core/Mailer.php";

//Middleware
require_once "middleware/AuthMiddleware.php";

/***--- Agregar todos los modelos*/
require_once "models/ProductModel.php";
require_once "models/ServiceModel.php";
require_once "models/CategoryModel.php";
require_once "models/BranchModel.php";
require_once "models/ImageModel.php";
require_once "models/ScheduleModel.php";
require_once "models/BlockModel.php";
require_once "models/InvoiceItemModel.php";
require_once "models/InvoiceModel.php";
require_once "models/AppointmentAnswerModel.php";
require_once "models/AppointmentModel.php";
require_once "models/UserModel.php";
require_once "models/BookingQuestionModel.php";
require_once "models/ExchangeRateModel.php";
require_once "models/DashboardModel.php";
require_once "models/ReportModel.php";

/***--- Agregar todos los controladores*/
require_once "controllers/ProductController.php";
require_once "controllers/ServiceController.php";
require_once "controllers/CategoryController.php";
require_once "controllers/BranchController.php";
require_once "controllers/ImageController.php";
require_once "controllers/ScheduleController.php";
require_once "controllers/BlockController.php";
require_once "controllers/InvoiceController.php";
require_once "controllers/AppointmentController.php";
require_once "controllers/UserController.php";
require_once "controllers/QuestionController.php";
require_once "controllers/ExchangeRateController.php";
require_once "controllers/DashboardController.php";
require_once "controllers/ReportController.php";

//Enrutador
require_once "routes/RoutesController.php";
$index = new RoutesController();
$index->index();
