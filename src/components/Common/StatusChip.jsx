import PropTypes from 'prop-types';
import Chip from '@mui/material/Chip';
import Box from '@mui/material/Box';
import { alpha, darken, lighten } from '@mui/material/styles';

//colores de los estados de la factura que no vienen de la BD
export const INVOICE_STATUS_COLORS = {
  1: '#D9A033', //Proforma
  2: '#3F9A6B', //Facturado
  3: '#C7584F', //Anulada
};

StatusChip.propTypes = {
  label: PropTypes.string,
  color: PropTypes.string,
  size: PropTypes.oneOf(['small', 'medium']),
};
//estado con fondo suave un punto de color y el texto oscuro del mismo tono
export function StatusChip({ label, color = '#7D8796', size = 'small' }) {
  return (
    <Chip
      size={size}
      label={label}
      icon={<Box component="span" sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: color, ml: '8px !important' }} />}
      sx={(theme) => ({
        backgroundColor: alpha(color, 0.14),
        color: darken(color, 0.45),
        border: '1px solid',
        borderColor: alpha(color, 0.35),
        fontWeight: 600,
        //en el tema oscuro el texto se aclara para que se lea
        ...theme.applyStyles('dark', { backgroundColor: alpha(color, 0.22), color: lighten(color, 0.55) }),
      })}
    />
  );
}
