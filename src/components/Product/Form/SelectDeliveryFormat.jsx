import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import InputLabel from '@mui/material/InputLabel';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';

SelectDeliveryFormat.propTypes = {
  field: PropTypes.object,
};
//mismos valores del ENUM de la BD
export function SelectDeliveryFormat({ field }) {
  const { t } = useTranslation('product');
  return (
    <>
      <InputLabel id="delivery_format">{t('fields.deliveryFormat')}</InputLabel>
      <Select {...field} labelId="delivery_format" label={t('fields.deliveryFormat')} value={field.value}>
        <MenuItem value="physical">{t('deliveryFormats.physical')}</MenuItem>
        <MenuItem value="digital">{t('deliveryFormats.digital')}</MenuItem>
      </Select>
    </>
  );
}
