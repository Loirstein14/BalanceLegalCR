import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import ListSubheader from '@mui/material/ListSubheader';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';

SelectItem.propTypes = {
  data: PropTypes.array,
  field: PropTypes.object,
  used: PropTypes.array,
  error: PropTypes.bool,
};
//producto o servicio de una línea
export function SelectItem({ field, data, used, error }) {
  const { t } = useTranslation('invoice');
  const services = data.filter((item) => item.type === 'S');
  const products = data.filter((item) => item.type === 'P');
  const option = (item) => (
    <MenuItem
      key={item.key}
      value={item.key}
      disabled={used.includes(item.key) && item.key !== field.value}
    >
      {item.name}
    </MenuItem>
  );
  return (
    <Select {...field} value={field.value} displayEmpty size="small" fullWidth error={error}>
      <MenuItem value="" disabled>
        {t('form.select')}
      </MenuItem>
      {/* MUI ocupa las opciones sueltas en el Select */}
      <ListSubheader>{t('form.services')}</ListSubheader>
      {services.map(option)}
      <ListSubheader>{t('form.products')}</ListSubheader>
      {products.map(option)}
    </Select>
  );
}
