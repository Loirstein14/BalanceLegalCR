import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import InputLabel from '@mui/material/InputLabel';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';

SelectClient.propTypes = {
  data: PropTypes.array,
  field: PropTypes.object,
};
//clientes con nombre y correo
export function SelectClient({ field, data }) {
  const { t } = useTranslation('appointment');
  return (
    <>
      <InputLabel id="client_id">{t('fields.client')}</InputLabel>
      <Select {...field} labelId="client_id" label={t('fields.client')} value={field.value}>
        {data &&
          data.map((client) => (
            <MenuItem key={client.id} value={client.id}>
              {client.name} — {client.email}
            </MenuItem>
          ))}
      </Select>
    </>
  );
}
