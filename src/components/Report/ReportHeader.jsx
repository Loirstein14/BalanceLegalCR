import { useContext } from 'react';
import PropTypes from 'prop-types';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Divider from '@mui/material/Divider';
import { useTranslation } from 'react-i18next';
import { format, parseISO } from 'date-fns';
import { UserContext } from '../../context/UserContext';

ReportHeader.propTypes = {
  title: PropTypes.string,
  from: PropTypes.string,
  to: PropTypes.string,
  filters: PropTypes.string,
};
//encabezado del reporte que también sale impreso
export function ReportHeader({ title, from, to, filters }) {
  const { t } = useTranslation('report');
  const { decodeToken } = useContext(UserContext);
  const userData = decodeToken();
  const dateText = (value) => format(parseISO(value), t('common:dateFormat'));
  return (
    <Box sx={{ mb: 2 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
        <Box>
          <Typography variant="h6" color="secondary" sx={{ fontWeight: 'bold' }}>
            Balance Legal CR
          </Typography>
          <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
            {title}
          </Typography>
          <Typography variant="body2">{t('header.range', { from: dateText(from), to: dateText(to) })}</Typography>
          {filters && <Typography variant="body2">{filters}</Typography>}
        </Box>
        {/* quién y cuándo lo generó */}
        <Box sx={{ textAlign: { sm: 'right' } }}>
          <Typography variant="body2">{t('header.by', { name: userData.name })}</Typography>
          <Typography variant="body2">
            {t('header.at', { date: format(new Date(), `${t('common:dateFormat')} HH:mm`) })}
          </Typography>
        </Box>
      </Box>
      <Divider sx={{ mt: 1 }} />
    </Box>
  );
}
