import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import InputLabel from '@mui/material/InputLabel';
import PropTypes from 'prop-types';
import { useContext } from 'react';
import { useTranslation } from 'react-i18next';
import { UserContext } from '../../../context/UserContext';

SelectBranch.propTypes = {
  data: PropTypes.array,
  field: PropTypes.object,
};
//sucursales para horarios bloqueos reservas y facturas
export function SelectBranch({ field, data }) {
  const { t } = useTranslation();
  const { decodeToken } = useContext(UserContext);
  const userData = decodeToken();
  //el encargado solo puede escoger su sucursal
  const branches =
    data && userData.rol?.name === 'Encargado' ? data.filter((branch) => branch.id === userData.branch_id) : data;
  return (
    <>
      <InputLabel id="branch">{t('range.branch')}</InputLabel>
      <Select {...field} labelId="branch" label={t('range.branch')} value={field.value}>
        {branches &&
          branches.map((branch) => (
            <MenuItem key={branch.id} value={branch.id}>
              {branch.name}
            </MenuItem>
          ))}
      </Select>
    </>
  );
}
