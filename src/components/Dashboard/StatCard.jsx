import PropTypes from 'prop-types';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';

StatCard.propTypes = {
  label: PropTypes.string,
  value: PropTypes.string,
};
//tarjeta con un número grande y su descripción
export function StatCard({ label, value }) {
  return (
    <Paper variant="outlined" sx={{ p: 2, height: '100%', borderTop: 4, borderTopColor: 'primary.main' }}>
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="h4" sx={{ fontWeight: 'bold', mt: 0.5 }}>
        {value}
      </Typography>
    </Paper>
  );
}
