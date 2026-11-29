<?php
class invoice
{
    //encargado fijo el mismo de AppointmentController
    private $idManager = 2;

    //GET historial de facturas del encargado
    public function index()
    {
        try {
            $response = new Response();
            //la sucursal sale del encargado
            $userM = new UserModel();
            $manager = $userM->getManager($this->idManager);
            $invoiceM = new InvoiceModel();
            $result = $invoiceM->getByBranch($manager->branch_id);
            $response->toJSON($result);
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //GET factura por id con sus líneas
    public function get($id)
    {
        try {
            $response = new Response();
            $invoiceM = new InvoiceModel();
            $result = $invoiceM->get($id);
            $response->toJSON($result);
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //GET encargado sucursal y porcentaje de impuesto
    public function header()
    {
        try {
            $response = new Response();
            $userM = new UserModel();
            $invoiceM = new InvoiceModel();
            $result = $userM->getManager($this->idManager);
            if (!empty($result)) {
                //el impuesto lo ocupa react para los totales en tiempo real
                $result->tax_rate = $invoiceM->getTaxRate();
            }
            $response->toJSON($result, Lang::get('manager.notFound'));
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //POST crear proforma o factura
    public function create()
    {
        try {
            $request = new Request();
            $response = new Response();
            $inputJSON = $request->getJSON();
            //la sucursal y el que emite salen del encargado
            $userM = new UserModel();
            $manager = $userM->getManager($this->idManager);
            //las líneas en 0 se quitan
            $inputJSON->items = $this->quitarCantidadCero($inputJSON);
            //si alguna regla falla se le devuelve el mensaje
            $mensaje = $this->validar($inputJSON, $manager);
            if ($mensaje) {
                $response->toJSON(null, $mensaje);
                return;
            }
            $invoiceM = new InvoiceModel();
            $result = $invoiceM->create($inputJSON, $manager);
            $response->toJSON($result);
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //PUT guardar o facturar una proforma
    public function update()
    {
        try {
            $request = new Request();
            $response = new Response();
            $inputJSON = $request->getJSON();
            $userM = new UserModel();
            $manager = $userM->getManager($this->idManager);
            $invoiceM = new InvoiceModel();
            //tiene que ser proforma y de la sucursal del encargado
            $proforma = empty($inputJSON->id) ? null : $invoiceM->get($inputJSON->id);
            if (empty($proforma) || $proforma->status_id != 1 || $proforma->branch_id != $manager->branch_id) {
                $response->toJSON(null, Lang::get('invoice.notEditable'));
                return;
            }
            //el cliente es el de la proforma y no se cambia
            $inputJSON->client_id = $proforma->client_id;
            //las líneas en 0 se quitan
            $inputJSON->items = $this->quitarCantidadCero($inputJSON);
            //mismas reglas que una factura nueva
            $mensaje = $this->validar($inputJSON, $manager);
            if ($mensaje) {
                $response->toJSON(null, $mensaje);
                return;
            }
            //is_proforma guarda los cambios y si no viene se factura
            if (!empty($inputJSON->is_proforma)) {
                $result = $invoiceM->updateProforma($proforma->id, $inputJSON);
            } else {
                $result = $invoiceM->issueProforma($proforma->id, $inputJSON, $manager);
            }
            $response->toJSON($result);
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //PUT anular una factura facturada
    public function cancel()
    {
        try {
            $request = new Request();
            $response = new Response();
            $inputJSON = $request->getJSON();
            $userM = new UserModel();
            $manager = $userM->getManager($this->idManager);
            $invoiceM = new InvoiceModel();
            //tiene que estar facturada y ser de la sucursal del encargado
            $invoice = empty($inputJSON->id) ? null : $invoiceM->get($inputJSON->id);
            if (empty($invoice) || $invoice->status_id != 2 || $invoice->branch_id != $manager->branch_id) {
                $response->toJSON(null, Lang::get('invoice.voidOnly'));
                return;
            }
            $result = $invoiceM->cancel($invoice->id);
            $response->toJSON($result);
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //devuelve solo las líneas que no están en 0
    private function quitarCantidadCero($objeto)
    {
        $items = [];
        if (isset($objeto->items) && is_array($objeto->items)) {
            foreach ($objeto->items as $item) {
                if (!isset($item->quantity) || $item->quantity != 0) {
                    $items[] = $item;
                }
            }
        }
        return $items;
    }
    //reglas de la factura devuelve el error o null
    private function validar($objeto, $manager)
    {
        $userM = new UserModel();
        $productM = new ProductModel();
        $serviceM = new ServiceModel();
        if (empty($objeto->client_id) || empty($userM->getCustomer($objeto->client_id))) {
            return Lang::get('invoice.clientInvalid');
        }
        if (count($objeto->items) == 0) {
            return Lang::get('invoice.itemsMin');
        }
        //ojo si no hay filas executeSQL devuelve null
        $products = $productM->all() ?: [];
        $services = $serviceM->getByBranch($manager->branch_id) ?: [];
        $usados = []; //para no repetir el mismo producto o servicio
        foreach ($objeto->items as $item) {
            $esProducto = !empty($item->product_id);
            $esServicio = !empty($item->service_id);
            //cada línea es un producto o un servicio
            if ($esProducto == $esServicio) {
                return Lang::get('invoice.lineItem');
            }
            //cantidad entera de 1 a 999
            if (!isset($item->quantity) || !ctype_digit((string) $item->quantity)
                || $item->quantity < 1 || $item->quantity > 999) {
                return Lang::get('invoice.quantity');
            }
            //que exista y se pueda vender
            $existe = false;
            foreach ($esProducto ? $products : $services as $row) {
                if ($row->id == ($esProducto ? $item->product_id : $item->service_id)) {
                    $existe = true;
                }
            }
            if (!$existe) {
                return $esProducto
                    ? Lang::get('invoice.productInvalid')
                    : Lang::get('invoice.serviceInvalid');
            }
            //sin repetidos mejor se sube la cantidad
            $clave = ($esProducto ? 'P' : 'S') . ($esProducto ? $item->product_id : $item->service_id);
            if (in_array($clave, $usados)) {
                return Lang::get('invoice.repeated');
            }
            $usados[] = $clave;
        }
        return null;
    }
}
