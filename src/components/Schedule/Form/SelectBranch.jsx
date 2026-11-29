import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import InputLabel from '@mui/material/InputLabel';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';

SelectBranch.propTypes = {
  data: PropTypes.array,
  field: PropTypes.object,
};
//sucursales para horarios y bloqueos
export function SelectBranch({ field, data }) {
  const { t } = useTranslation();
  return (
    <>
      <InputLabel id="branch">{t('range.branch')}</InputLabel>
      <Select {...field} labelId="branch" label={t('range.branch')} value={field.value}>
        {data &&
          data.map((branch) => (
            <MenuItem key={branch.id} value={branch.id}>
              {branch.name}
            </MenuItem>
          ))}
      </Select>
    </>
  );
}
