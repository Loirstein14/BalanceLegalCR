<?php
class invoice
{
    //GET facturas según el rol del usuario
    public function index()
    {
        try {
            $response = new Response();
            $invoiceM = new InvoiceModel();
            switch (AuthMiddleware::role()) {
                case 'Administrador':
                    $result = $invoiceM->all();
                    break;
                case 'Encargado':
                    $result = $invoiceM->getByBranch(AuthMiddleware::managerBranch());
                    break;
                default:
                    $result = $invoiceM->getByClient(AuthMiddleware::user()->id);
            }
            $response->toJSON($result, Lang::get('invoice.empty'));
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
            if (empty($result) || !AuthMiddleware::canAccess($result->branch_id, $result->client_id)) {
                $response->toJSON(null, Lang::get('invoice.notFound'));
                return;
            }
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
            //el administrador no tiene sucursal y la escoge en la factura
            $result = AuthMiddleware::role() == 'Administrador'
                ? (object) ['id' => AuthMiddleware::user()->id, 'name' => AuthMiddleware::user()->name, 'branch_id' => null, 'branch' => null]
                : $userM->getManager(AuthMiddleware::user()->id);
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
            //la sucursal y el que emite salen del usuario
            $manager = $this->issuer($inputJSON->branch_id ?? null);
            if (empty($manager)) {
                $response->toJSON(null, $this->issuerError());
                return;
            }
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
            $invoiceM = new InvoiceModel();
            $proforma = empty($inputJSON->id) ? null : $invoiceM->get($inputJSON->id);
            if (empty($proforma)) {
                $response->toJSON(null, Lang::get('invoice.notEditable'));
                return;
            }
            //el administrador usa la sucursal de la proforma
            $manager = $this->issuer($proforma->branch_id);
            if (empty($manager)) {
                $response->toJSON(null, $this->issuerError());
                return;
            }
            //tiene que ser proforma y de la sucursal del encargado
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
            $invoiceM = new InvoiceModel();
            $invoice = empty($inputJSON->id) ? null : $invoiceM->get($inputJSON->id);
            if (empty($invoice)) {
                $response->toJSON(null, Lang::get('invoice.voidOnly'));
                return;
            }
            $manager = $this->issuer($invoice->branch_id);
            if (empty($manager)) {
                $response->toJSON(null, $this->issuerError());
                return;
            }
            //tiene que estar facturada y ser de la sucursal del encargado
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
    //POST enviar al cliente el PDF que arma react
    public function sendEmail()
    {
        try {
            $request = new Request();
            $response = new Response();
            $inputJSON = $request->getJSON();
            $invoiceM = new InvoiceModel();
            $invoice = empty($inputJSON->id) ? null : $invoiceM->get($inputJSON->id);
            //solo facturas en firme de la sucursal del encargado
            $manager = empty($invoice) ? null : $this->issuer($invoice->branch_id);
            if (empty($invoice) || empty($manager) || $invoice->status_id != 2 || $invoice->branch_id != $manager->branch_id) {
                $response->toJSON(null, Lang::get('invoice.emailOnly'));
                return;
            }
            //el PDF viene en base64 y tiene que ser un PDF de verdad
            $pdf = empty($inputJSON->pdf) ? false : base64_decode($inputJSON->pdf, true);
            if ($pdf === false || strncmp($pdf, '%PDF-', 5) !== 0 || strlen($pdf) > 2 * 1024 * 1024) {
                $response->toJSON(null, Lang::get('invoice.pdfInvalid'));
                return;
            }
            //el correo sale de la BD y no del navegador
            $mailer = new Mailer();
            $enviado = $mailer->send(
                $invoice->client_email,
                $invoice->client_name,
                Lang::get('invoice.emailSubject', ['number' => $invoice->number]),
                $this->correoHtml($invoice),
                Lang::get('invoice.emailText', ['client' => $invoice->client_name, 'number' => $invoice->number]),
                [['name' => $invoice->number . '.pdf', 'content' => $pdf, 'type' => 'application/pdf']]
            );
            if (!$enviado) {
                $logger = new Logger();
                $logger->error('Factura ' . $invoice->number . ': ' . $mailer->error);
                $response->toJSON(null, Lang::get('invoice.emailError'));
                return;
            }
            $result = $invoiceM->markEmailed($invoice->id);
            $response->toJSON($result);
        } catch (Exception $e) {
            handleException($e);
        }
    }
    //cuerpo del correo de la factura en html
    private function correoHtml($invoice)
    {
        //los datos se escapan para no meter html en el correo
        $e = fn($value) => htmlspecialchars($value ?? '', ENT_QUOTES, 'UTF-8');
        $total = number_format($invoice->total, 2, ',', ' ');
        $titulo = Lang::get('invoice.emailSubject', ['number' => $e($invoice->number)]);
        $texto = Lang::get('invoice.emailText', ['client' => $e($invoice->client_name), 'number' => $e($invoice->number)]);
        return "
    <div style='font-family:Arial,sans-serif;max-width:560px;margin:auto;border:1px solid #ddd'>
      <div style='background:#1A3D6E;color:#fff;padding:16px 24px'>
        <h2 style='margin:0'>{$e($invoice->business_name)}</h2>
        <p style='margin:4px 0 0'>$titulo</p>
      </div>
      <div style='padding:24px;color:#222'>
        <p>$texto</p>
        <p><b>Total:</b> CRC $total</p>
        <p style='color:#666;font-size:12px'>{$e($invoice->branch_name)} · {$e($invoice->branch_phone)} · {$e($invoice->branch_email)}</p>
      </div>
    </div>";
    }
    //quien emite la factura y en qué sucursal
    private function issuer($idBranch)
    {
        $userM = new UserModel();
        $branchM = new BranchModel();
        $user = AuthMiddleware::user();
        if (AuthMiddleware::role() == 'Encargado') {
            //el encargado factura en su sucursal
            return $userM->getManager($user->id);
        }
        //el administrador factura en la sucursal que escoge
        $branch = empty($idBranch) ? null : $branchM->get($idBranch);
        if (empty($branch)) {
            return null;
        }
        return (object) ['id' => $user->id, 'name' => $user->name, 'branch_id' => $branch->id, 'branch' => $branch->name];
    }
    //mensaje cuando no hay quien emita
    private function issuerError()
    {
        return AuthMiddleware::role() == 'Encargado'
            ? Lang::get('manager.notFound')
            : Lang::get('invoice.branchRequired');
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
