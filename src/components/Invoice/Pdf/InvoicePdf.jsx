import PropTypes from 'prop-types';
import { Document, Page, View, Text, Image, StyleSheet } from '@react-pdf/renderer';
import logoBlanco from '../../../assets/logo-balance-legal-blanco.png';
import { number } from '../../../i18n/format';

//colores del tema de la app
const NAVY = '#1A3D6E';
const LIGHT = '#EEF1F7';

//la fuente Helvetica no trae el símbolo del colón por eso se usa CRC
const crc = (value) => `CRC ${number(value, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

//estilos del PDF parecidos a CSS
const styles = StyleSheet.create({
  page: { fontFamily: 'Helvetica', fontSize: 9, color: '#222', paddingBottom: 50 },
  header: { backgroundColor: NAVY, color: '#fff', padding: 24, flexDirection: 'row', justifyContent: 'space-between' },
  brand: { flexDirection: 'row', alignItems: 'center' },
  logo: { width: 46, height: 46, marginRight: 10 },
  business: { fontSize: 16, fontFamily: 'Helvetica-Bold' },
  docTitle: { fontSize: 14, fontFamily: 'Helvetica-Bold', textAlign: 'right' },
  right: { textAlign: 'right' },
  body: { paddingHorizontal: 24, paddingTop: 16 },
  columns: { flexDirection: 'row', gap: 16, marginBottom: 14 },
  box: { flex: 1, backgroundColor: LIGHT, padding: 10, borderRadius: 4 },
  boxTitle: { fontFamily: 'Helvetica-Bold', color: NAVY, marginBottom: 4, fontSize: 10 },
  bold: { fontFamily: 'Helvetica-Bold' },
  row: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#ddd', paddingVertical: 5 },
  headRow: { flexDirection: 'row', backgroundColor: NAVY, color: '#fff', paddingVertical: 5, fontFamily: 'Helvetica-Bold' },
  cDesc: { flex: 4, paddingHorizontal: 4 },
  cType: { flex: 1.4, paddingHorizontal: 4 },
  cQty: { flex: 1, paddingHorizontal: 4, textAlign: 'right' },
  cMoney: { flex: 2, paddingHorizontal: 4, textAlign: 'right' },
  totals: { alignSelf: 'flex-end', width: 220, marginTop: 10 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 },
  grandTotal: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4, paddingTop: 4, borderTopWidth: 1, borderTopColor: NAVY, fontSize: 11, fontFamily: 'Helvetica-Bold' },
  voided: { position: 'absolute', top: 330, left: 120, fontSize: 70, color: '#d32f2f', opacity: 0.18, transform: 'rotate(-30deg)' },
  footer: { position: 'absolute', bottom: 20, left: 24, right: 24, fontSize: 8, color: '#777', flexDirection: 'row', justifyContent: 'space-between' },
});

InvoicePdf.propTypes = {
  invoice: PropTypes.object.isRequired,
  t: PropTypes.func.isRequired,
};
//comprobante tipo factura que se descarga o se manda por correo
export function InvoicePdf({ invoice, t }) {
  const status = t(`common:invoiceStatus.${invoice.status_id}`, { defaultValue: invoice.status });
  //la proforma no es factura en firme
  const title = invoice.status_id === 1 ? t('pdf.proforma') : t('pdf.invoice');
  return (
    <Document title={invoice.number} author={invoice.business_name}>
      <Page size="LETTER" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.brand}>
            <Image src={logoBlanco} style={styles.logo} />
            <View>
              <Text style={styles.business}>{invoice.business_name}</Text>
              <Text>{invoice.branch_name}</Text>
              <Text>{invoice.branch_address}</Text>
              <Text>
                Tel. {invoice.branch_phone} · {invoice.branch_email}
              </Text>
            </View>
          </View>
          <View>
            <Text style={styles.docTitle}>{title}</Text>
            <Text style={styles.right}>{invoice.number}</Text>
            <Text style={styles.right}>
              {t('fields.date')}: {invoice.invoice_date}
            </Text>
            <Text style={styles.right}>
              {t('fields.status')}: {status}
            </Text>
          </View>
        </View>

        <View style={styles.body}>
          <View style={styles.columns}>
            <View style={styles.box}>
              <Text style={styles.boxTitle}>{t('fields.client')}</Text>
              <Text style={styles.bold}>{invoice.client_name}</Text>
              <Text>{t('detail.idNumber', { value: invoice.client_id_number })}</Text>
              <Text>{t('detail.email', { value: invoice.client_email })}</Text>
              {invoice.client_phone && <Text>{t('detail.phone', { value: invoice.client_phone })}</Text>}
            </View>
            <View style={styles.box}>
              <Text style={styles.boxTitle}>{t('pdf.issueData')}</Text>
              <Text>{t('detail.issuer', { value: invoice.issuer || '-' })}</Text>
              {invoice.appointment_id && (
                <>
                  <Text>{t('detail.appointment', { value: invoice.appointment_id })}</Text>
                  <Text>{t('detail.appointmentDate', { value: invoice.appointment_date })}</Text>
                  <Text>{t('detail.provider', { value: invoice.provider })}</Text>
                </>
              )}
            </View>
          </View>

          {/* detalle de líneas */}
          <View style={styles.headRow}>
            <Text style={styles.cDesc}>{t('fields.description')}</Text>
            <Text style={styles.cType}>{t('fields.type')}</Text>
            <Text style={styles.cQty}>{t('fields.quantity')}</Text>
            <Text style={styles.cMoney}>{t('fields.price')}</Text>
            <Text style={styles.cMoney}>{t('fields.subtotal')}</Text>
          </View>
          {invoice.items.map((item) => (
            <View style={styles.row} key={item.id} wrap={false}>
              <Text style={styles.cDesc}>{item.description}</Text>
              <Text style={styles.cType}>{item.service_id ? t('itemType.service') : t('itemType.product')}</Text>
              <Text style={styles.cQty}>{item.quantity}</Text>
              <Text style={styles.cMoney}>{crc(item.unit_price)}</Text>
              <Text style={styles.cMoney}>{crc(item.line_subtotal)}</Text>
            </View>
          ))}

          {/* totales */}
          <View style={styles.totals}>
            <View style={styles.totalRow}>
              <Text>{t('fields.subtotal')}</Text>
              <Text>{crc(invoice.subtotal)}</Text>
            </View>
            <View style={styles.totalRow}>
              <Text>{t('fields.tax', { rate: Number(invoice.tax_rate) })}</Text>
              <Text>{crc(invoice.tax_total)}</Text>
            </View>
            <View style={styles.grandTotal}>
              <Text>{t('fields.totalToPay')}</Text>
              <Text>{crc(invoice.total)}</Text>
            </View>
          </View>
        </View>

        {/* marca de agua si está anulada */}
        {invoice.status_id === 3 && <Text style={styles.voided}>{status.toUpperCase()}</Text>}

        <View style={styles.footer} fixed>
          <Text>{t('pdf.footer', { business: invoice.business_name })}</Text>
          <Text render={({ pageNumber, totalPages }) => t('pdf.page', { page: pageNumber, total: totalPages })} />
        </View>
      </Page>
    </Document>
  );
}
