<?php
class ProductModel
{
    public $enlace;
    public function __construct()
    {
        $this->enlace = new MySqlConnect(); //Conectarse a la BD
    }
    //productos activos con la cantidad vendida para ordenar por más vendidos
    public function all()
    {
        try {
            //solo cuentan las facturas en firme y el producto sin ventas queda en 0
            $vSql = "SELECT p.id, p.name, p.price, p.image_path, p.category_id, c.name AS category,
                            COALESCE(v.sold, 0) AS sold
                     FROM products p
                     JOIN product_categories c ON p.category_id = c.id
                     LEFT JOIN (SELECT ii.product_id, SUM(ii.quantity) AS sold
                                FROM invoice_items ii
                                JOIN invoices i ON i.id = ii.invoice_id AND i.status_id = 2
                                WHERE ii.product_id IS NOT NULL
                                GROUP BY ii.product_id) v ON v.product_id = p.id
                     WHERE p.is_active = 1
                     ORDER BY p.name;";
            $vResultado = $this->enlace->ExecuteSQL($vSql);
            return $vResultado;
        } catch (Exception $e) {
            handleException($e);
        }
    }
    public function get($id)
    {
        try {
            //estos campos son para precargar el form de editar
            $vSql = "SELECT p.id, p.name, p.description, p.price, p.image_path, p.delivery_days,
                            p.category_id, p.delivery_format AS delivery_format_code,
                            c.name AS category,
                            CASE p.delivery_format WHEN 'digital' THEN 'Digital' ELSE 'Físico' END AS delivery_format
                     FROM products p, product_categories c
                     WHERE p.category_id = c.id AND p.id = ?;";
            $vResultado = $this->enlace->ExecuteSQL($vSql, [$id]);
            if (!empty($vResultado)) {
                return $vResultado[0];
            }
            return $vResultado;
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //ver si ya hay otro producto con ese nombre
    public function nameExists($name, $idProduct = 0)
    {
        try {
            $vSql = "SELECT id FROM products WHERE name = ? AND id <> ?;";
            $vResultado = $this->enlace->ExecuteSQL($vSql, [$name, $idProduct]);
            return !empty($vResultado);
        } catch (Exception $e) {
            handleException($e);
        }
    }
    public function create($objeto)
    {
        try {
            $sql = "INSERT INTO products (category_id, name, description, price, delivery_format, delivery_days)
                    VALUES (?, ?, ?, ?, ?, ?);";
            $idProduct = $this->enlace->executeSQL_DML_last($sql, [
                $objeto->category_id,
                $objeto->name,
                $objeto->description,
                $objeto->price,
                $objeto->delivery_format,
                $objeto->delivery_days,
            ]);
            return $this->get($idProduct);
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //el id viene dentro del objeto
    public function update($objeto)
    {
        try {
            $sql = "UPDATE products
                    SET category_id = ?, name = ?, description = ?, price = ?,
                        delivery_format = ?, delivery_days = ?
                    WHERE id = ?;";
            $cResults = $this->enlace->executeSQL_DML($sql, [
                $objeto->category_id,
                $objeto->name,
                $objeto->description,
                $objeto->price,
                $objeto->delivery_format,
                $objeto->delivery_days,
                $objeto->id,
            ]);
            return $this->get($objeto->id);
        } catch (Exception $e) {
            handleException($e);
        }
    }
}
