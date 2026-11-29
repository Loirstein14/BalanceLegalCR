<?php
//localhost/appbalancelegalcr/apibalancelegalcr/exchangerate
class exchangerate
{
    //GET tipo de cambio del dólar de Hacienda
    public function index()
    {
        try {
            $response = new Response();
            $exchangeM = new ExchangeRateModel();
            $result = $exchangeM->getDollar();
            $response->toJSON($result, Lang::get('exchange.unavailable'));
        } catch (Exception $e) {
            handleException($e);
        }
    }
}
