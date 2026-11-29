import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import InputLabel from '@mui/material/InputLabel';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';

SelectCategory.propTypes = {
  data: PropTypes.array,
  field: PropTypes.object,
};
//categorías de la BD
export function SelectCategory({ field, data }) {
  const { t } = useTranslation('product');
  return (
    <>
      <InputLabel id="category">{t('fields.category')}</InputLabel>
      <Select {...field} labelId="category" label={t('fields.category')} value={field.value}>
        {data &&
          data.map((category) => (
            <MenuItem key={category.id} value={category.id}>
              {t(`categories.${category.id}`, { defaultValue: category.name })}
            </MenuItem>
          ))}
      </Select>
    </>
  );
}
