import PropTypes from 'prop-types';
import Paper from '@mui/material/Paper';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Divider from '@mui/material/Divider';
import { useTranslation } from 'react-i18next';
import { format, parseISO } from 'date-fns';
import { money } from '../../../i18n/format';

AppointmentSummary.propTypes = {
  service: PropTypes.object,
  taxRate: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  date: PropTypes.string,
  time: PropTypes.string,
};
//resumen de la reserva con el costo estimado
export function AppointmentSummary({ service, taxRate, date, time }) {
  const { t } = useTranslation('appointment');
  //sin servicio no hay nada que resumir
  if (!service) return null;
  const rate = Number(taxRate || 0);
  const price = Number(service.price);
  const tax = Math.round(price * rate) / 100;

  //fila con etiqueta y valor
  const row = (label, value, bold = false) => (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', py: 0.25 }}>
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="body2" sx={{ fontWeight: bold ? 'bold' : 'normal' }}>
        {value}
      </Typography>
    </Box>
  );

  return (
    <Paper variant="outlined" sx={{ p: 2, m: 1, borderColor: 'secondary.main' }}>
      <Typography variant="h6" color="secondary" gutterBottom>
        {t('summary.title')}
      </Typography>
      {row(t('fields.service'), service.name)}
      {row(t('fields.modality'), t(`service:modalities.${service.modality}`, { defaultValue: service.modality }))}
      {row(t('fields.duration'), t('common:hours', { count: service.duration_minutes / 60 }))}
      {date && row(t('fields.date'), format(parseISO(date), t('common:dateFormat')))}
      {time && row(t('fields.time'), time)}
      <Divider sx={{ my: 1 }} />
      {row(t('summary.price'), money(price))}
      {row(t('summary.tax', { rate }), money(tax))}
      {row(t('summary.total'), money(price + tax), true)}
      <Typography variant="caption" color="text.secondary">
        {t('summary.note')}
      </Typography>
    </Paper>
  );
}
