import PropTypes from 'prop-types';
import Paper from '@mui/material/Paper';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

ChartCard.propTypes = {
  title: PropTypes.string,
  note: PropTypes.string,
  empty: PropTypes.string,
  children: PropTypes.node,
};
//marco de cada gráfico con su título y un mensaje si no hay datos
export function ChartCard({ title, note, empty, children }) {
  return (
    <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
      <Typography variant="h6" sx={{ fontSize: '1rem', fontWeight: 'bold' }}>
        {title}
      </Typography>
      {note && (
        <Typography variant="caption" color="text.secondary">
          {note}
        </Typography>
      )}
      <Box sx={{ mt: 1 }}>
        {empty ? (
          <Typography color="text.secondary" sx={{ py: 6, textAlign: 'center' }}>
            {empty}
          </Typography>
        ) : (
          children
        )}
      </Box>
    </Paper>
  );
}
