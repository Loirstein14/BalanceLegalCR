import PropTypes from 'prop-types';
import Container from '@mui/material/Container';
import Paper from '@mui/material/Paper';
import Grid from '@mui/material/Grid';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { useTranslation } from 'react-i18next';
import logoBlanco from '../../assets/logo-balance-legal-blanco.png';

AuthLayout.propTypes = {
  children: PropTypes.node,
  maxWidth: PropTypes.string,
};
//marco del login y del registro con el panel de la marca a la izquierda
export function AuthLayout({ children, maxWidth = 'md' }) {
  const { t } = useTranslation('user');
  const points = ['book', 'track', 'invoices'];
  return (
    <Container maxWidth={maxWidth} sx={{ my: { xs: 2, md: 5 } }}>
      <Paper elevation={3} sx={{ overflow: 'hidden' }}>
        <Grid container>
          {/* panel de la marca que se esconde en el celular */}
          <Grid
            size={{ xs: 12, md: 5 }}
            sx={{
              display: { xs: 'none', md: 'flex' },
              flexDirection: 'column',
              justifyContent: 'center',
              p: 5,
              color: 'common.white',
              background: 'linear-gradient(160deg, #1A3D6E 0%, #0F2A50 100%)',
            }}
          >
            <Box component="img" src={logoBlanco} alt={t('common:logoAlt')} sx={{ width: 72, height: 72, mb: 2 }} />
            <Typography variant="h5" sx={{ color: 'common.white', mb: 1 }}>
              Balance Legal CR
            </Typography>
            <Typography sx={{ color: 'secondary.light', mb: 3 }}>{t('auth.tagline')}</Typography>
            {points.map((key) => (
              <Box key={key} sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start', mb: 1.5 }}>
                <CheckCircleIcon sx={{ color: 'secondary.main', fontSize: 20, mt: '2px' }} />
                <Typography variant="body2" sx={{ color: 'rgba(255, 255, 255, 0.85)' }}>
                  {t(`auth.points.${key}`)}
                </Typography>
              </Box>
            ))}
          </Grid>
          <Grid size={{ xs: 12, md: 7 }} sx={{ p: { xs: 3, md: 5 } }}>
            {children}
          </Grid>
        </Grid>
      </Paper>
    </Container>
  );
}
