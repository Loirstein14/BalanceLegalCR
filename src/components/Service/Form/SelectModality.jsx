import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import InputLabel from '@mui/material/InputLabel';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';

SelectModality.propTypes = {
  field: PropTypes.object,
};
//mismos valores del ENUM de la BD
export function SelectModality({ field }) {
  const { t } = useTranslation('service');
  return (
    <>
      <InputLabel id="modality">{t('fields.modality')}</InputLabel>
      <Select {...field} labelId="modality" label={t('fields.modality')} value={field.value}>
        <MenuItem value="in_person">{t('modalities.in_person')}</MenuItem>
        <MenuItem value="virtual">{t('modalities.virtual')}</MenuItem>
        <MenuItem value="home">{t('modalities.home')}</MenuItem>
      </Select>
    </>
  );
}
