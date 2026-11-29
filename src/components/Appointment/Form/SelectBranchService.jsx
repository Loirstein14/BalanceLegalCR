import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import InputLabel from '@mui/material/InputLabel';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import { money } from '../../../i18n/format';

SelectBranchService.propTypes = {
  data: PropTypes.array,
  field: PropTypes.object,
};
//servicios de la sucursal con duración y precio
export function SelectBranchService({ field, data }) {
  const { t } = useTranslation('appointment');
  //pasa los minutos a horas
  const duration = (minutes) => t('common:hours', { count: minutes / 60 });
  return (
    <>
      <InputLabel id="service_id">{t('fields.service')}</InputLabel>
      <Select {...field} labelId="service_id" label={t('fields.service')} value={field.value}>
        {data &&
          data.map((service) => (
            <MenuItem key={service.id} value={service.id}>
              {service.name} · {duration(service.duration_minutes)} · {money(service.price)}
            </MenuItem>
          ))}
      </Select>
    </>
  );
}
