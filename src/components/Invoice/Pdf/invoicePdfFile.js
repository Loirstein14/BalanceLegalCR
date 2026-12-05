import { createElement } from 'react';
import InvoiceService from '../../../services/InvoiceService';

//arma el PDF en el navegador y lo devuelve como Blob
//la librería se carga solo cuando se ocupa para no hacer pesada la app
export async function invoicePdfBlob(invoice, t) {
  const [{ pdf }, { InvoicePdf }] = await Promise.all([import('@react-pdf/renderer'), import('./InvoicePdf')]);
  return pdf(createElement(InvoicePdf, { invoice, t })).toBlob();
}

//descarga el PDF con el número de la factura como nombre
export async function downloadInvoicePdf(invoice, t) {
  const blob = await invoicePdfBlob(invoice, t);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${invoice.number}.pdf`;
  link.click();
  //se libera la memoria cuando ya empezó la descarga
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

//pasa el Blob a base64 para mandarlo en el JSON
function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    //el resultado viene como data:application/pdf;base64,xxxx
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

//manda el PDF al API y el API lo adjunta al correo del cliente
export async function sendInvoicePdf(invoice, t) {
  const blob = await invoicePdfBlob(invoice, t);
  const base64 = await blobToBase64(blob);
  return InvoiceService.sendEmail({ id: invoice.id, pdf: base64 });
}
