import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import InputLabel from '@mui/material/InputLabel';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';

SelectDuration.propTypes = {
  field: PropTypes.object,
};
//duración de 1 o 2 horas en minutos
export function SelectDuration({ field }) {
  const { t } = useTranslation('service');
  return (
    <>
      <InputLabel id="duration_minutes">{t('fields.duration')}</InputLabel>
      <Select {...field} labelId="duration_minutes" label={t('fields.duration')} value={field.value}>
        <MenuItem value={60}>{t('common:hours', { count: 1 })}</MenuItem>
        <MenuItem value={120}>{t('common:hours', { count: 2 })}</MenuItem>
      </Select>
    </>
  );
}
