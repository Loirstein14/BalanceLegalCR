<?php

use Psr\Log\LoggerInterface;
class MySqlConnect {
	private $result;
	private $sql;
	private $username;
	private $password;
	private $host;
	private $dbname;
	private $link;

	private $log;
	
	public function __construct() {
		// Parametros de conexión
		$this->username = Config::get('DB_USERNAME');
		$this->password = Config::get('DB_PASSWORD');
		$this->host = Config::get('DB_HOST');
		$this->dbname = Config::get('DB_DBNAME');
		//Instancia Log
		$this->log = new Logger();
	}
	/**
	 * Establecer la conexión
	 */
	public function connect() {
		try {
			$this->link = new mysqli ( $this->host, $this->username, $this->password, $this->dbname );
			//tildes y eñes bien guardadas
			$this->link->set_charset('utf8mb4');
			//NOW() y CURDATE() en hora de Costa Rica que no cambia de horario en el año
			$this->link->query("SET time_zone = '-06:00'");
			
		} catch ( Exception $e ) {
			handleException($e);
		}
	}
	/**
	 * Lo único que le cambiamos a la clase del profe: los métodos reciben
	 * un arreglo de parámetros opcional. En el SQL se pone ? donde va cada valor:
	 *   $this->enlace->executeSQL("SELECT * FROM products WHERE id = ?", [$id]);
	 * Así MySQL recibe los valores aparte del SQL (consulta preparada) y no hay
	 * chance de inyección SQL, ni se cae si un nombre trae un apóstrofo.
	 * Todas las consultas se ejecutan así (aunque no lleven ?), para que los
	 * números siempre lleguen como número y no como texto.
	 */
	private function ejecutar($sql, $params) {
		return $this->link->execute_query ( $sql, empty($params) ? null : array_values($params) );
	}
	/**
	 * Ejecutar una setencia SQL tipo SELECT
	 * @param $sql - string sentencia SQL (con ? para los valores)
	 * @param $params - array valores que van en los ?, en orden
	 * @param $resultType - tipo de formato del resultado (obj,asoc,num)
	 * @return $resultType
	 */
	//
	public function executeSQL($sql,$params=[],$resultType="obj") {
		//Por si se llama como antes: executeSQL($sql,"asoc")
		if (is_string($params)) {
			$resultType = $params;
			$params = [];
		}
		$lista = NULL;
		try {
			$this->connect();	
			if ($result = $this->ejecutar ( $sql, $params )) {
				//Se recorre de la primera fila a la última para respetar el ORDER BY
				for ($num_fila = 0; $num_fila < $result->num_rows; $num_fila++) {
					$result->data_seek ( $num_fila );
					switch ($resultType){
						case "obj":
							$lista [] = mysqli_fetch_object ( $result );
							break;
						case "asoc":
							$lista [] = mysqli_fetch_assoc( $result );
							break;
						case "num":
							$lista [] = mysqli_fetch_row( $result );
							break;
						default:
							$lista [] = mysqli_fetch_object ( $result );
							break;
					}
					
					
				}
			} else {
				throw new \Exception('Error: Falló la ejecución de la sentencia'.$this->link->errno.' '.$this->link->error);
			}
			$this->link->close();
			return $lista;
		} catch ( Exception $e ) {
			handleException($e);
		}
	}
	/**
	 * Ejecutar una setencia SQL tipo INSERT,UPDATE
	 * @param $sql - string sentencia SQL (con ? para los valores)
	 * @param $params - array valores que van en los ?, en orden
	 * @return $num_result - numero de resultados de la ejecución
	 */
	//
	public function executeSQL_DML($sql,$params=[]) {
		$num_results = 0;
		$lista = NULL;
		try {
			$this->connect();
			if ($result = $this->ejecutar ( $sql, $params )) {
				$num_results = mysqli_affected_rows ( $this->link );
			}
			$this->link->close ();
			return $num_results;
		} catch ( Exception $e ) {
			handleException($e);
		}
	}
	/**
	 * Ejecutar una setencia SQL tipo INSERT,UPDATE
	 * @param $sql - string sentencia SQL (con ? para los valores)
	 * @param $params - array valores que van en los ?, en orden
	 * @return $num_result- último id insertado
	 */
	//
	public function executeSQL_DML_last($sql,$params=[]) {
		$num_results = 0;
		$lista = NULL;
		try {
			$this->connect();
			if ($result = $this->ejecutar ( $sql, $params )) {
				$num_results =$this->link->insert_id;
				
			}
			
			$this->link->close ();
			return $num_results;
		} catch ( Exception $e ) {
			handleException($e);
		}
	}
}
