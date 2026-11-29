import { useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import PropTypes from 'prop-types';
import { format, parseISO } from 'date-fns';
import ExchangeRateService from '../../services/ExchangeRateService';
import { useTranslation } from 'react-i18next';
import { number } from '../../i18n/format';

DollarTotal.propTypes = {
  total: PropTypes.number,
  align: PropTypes.string,
};
//total en dólares con el tipo de cambio de Hacienda
export function DollarTotal({ total, align = 'right' }) {
  const { t } = useTranslation('invoice');
  const [rate, setRate] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    ExchangeRateService.getDollar()
      .then((response) => setRate(response.data))
      .catch((error) => {
        console.log(error);
        setError(typeof error.response?.data === 'string' ? error.response.data : t('dollar.unavailable'));
      });
  }, []);

  if (error) {
    return (
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textAlign: align }}>
        {error}
      </Typography>
    );
  }
  if (!rate) {
    return (
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textAlign: align }}>
        {t('dollar.loading')}
      </Typography>
    );
  }
  //colones entre el tipo de cambio de venta
  const dollars = total / rate.sale;
  return (
    <Box sx={{ textAlign: align }}>
      <Typography variant="body1" sx={{ fontWeight: 'bold' }}>
        {t('dollar.total', { value: number(dollars, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) })}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        {t('dollar.rate', {
          rate: number(rate.sale, { minimumFractionDigits: 2 }),
          date: format(parseISO(rate.date), t('common:dateFormat')),
        })}{' '}
        · {rate.source}
      </Typography>
    </Box>
  );
}
