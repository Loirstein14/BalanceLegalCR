<?php
//localhost/appbalancelegalcr/apibalancelegalcr/image
class image
{
    //POST subir imagen con file type e id
    public function create()
    {
        try {
            $request = new Request();
            $response = new Response();
            $inputFILE = $request->getBody();
            $image = new ImageModel();
            $result = $image->uploadFile($inputFILE);
            $response->toJSON($result, Lang::get('image.invalid'));
        } catch (Exception $e) {
            handleException($e);
        }
    }
}
