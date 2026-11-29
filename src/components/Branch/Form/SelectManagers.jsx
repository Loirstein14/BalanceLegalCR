import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import InputLabel from '@mui/material/InputLabel';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';

SelectManagers.propTypes = {
  data: PropTypes.array,
  field: PropTypes.object,
};
//encargados igual que SelectGenres del profe
export function SelectManagers({ field, data }) {
  const { t } = useTranslation('branch');
  return (
    <>
      <InputLabel id="managers">{t('fields.managers')}</InputLabel>
      <Select {...field} labelId="managers" label={t('fields.managers')} multiple value={field.value}>
        {data &&
          data.map((manager) => (
            <MenuItem key={manager.id} value={manager.id}>
              {manager.name}
            </MenuItem>
          ))}
      </Select>
    </>
  );
}
