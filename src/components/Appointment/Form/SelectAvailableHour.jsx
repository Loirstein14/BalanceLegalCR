import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import InputLabel from '@mui/material/InputLabel';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';

SelectAvailableHour.propTypes = {
  data: PropTypes.array,
  field: PropTypes.object,
  disabled: PropTypes.bool,
};
//horas libres que calcula el API
export function SelectAvailableHour({ field, data, disabled }) {
  const { t } = useTranslation('appointment');
  return (
    <>
      <InputLabel id="start_time">{t('fields.time')}</InputLabel>
      <Select {...field} labelId="start_time" label={t('fields.time')} value={field.value} disabled={disabled}>
        {data &&
          data.map((hour) => (
            <MenuItem key={hour.start_time} value={hour.start_time}>
              {hour.label}
            </MenuItem>
          ))}
      </Select>
    </>
  );
}
