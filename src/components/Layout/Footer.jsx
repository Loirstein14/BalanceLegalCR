// eslint-disable-next-line no-unused-vars
import React from 'react';
import { Box, Container, Typography } from '@mui/material';
import Grid from '@mui/material/Grid';
import { alpha } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import logoBlanco from '../../assets/logo-balance-legal-blanco.png';

//pie de página con los datos del curso y la lavanda del logo
export function Footer() {
  const { t } = useTranslation();
  return (
    <Box
      component="footer"
      className="no-print"
      sx={{ bgcolor: 'primary.dark', color: alpha('#FFFFFF', 0.8), py: 3, borderTop: '3px solid', borderColor: 'secondary.main' }}
    >
      <Container maxWidth="xl">
        <Grid container spacing={2} sx={{ alignItems: 'center' }}>
          <Grid size={{ xs: 12, md: 4 }} sx={{ textAlign: { xs: 'center', md: 'left' } }}>
            <Typography variant="body2">{t('footer.university')}</Typography>
            <Typography variant="caption" sx={{ color: 'secondary.main' }}>
              {t('footer.course')}
            </Typography>
          </Grid>
          <Grid size={{ xs: 12, md: 4 }} sx={{ textAlign: 'center' }}>
            <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}>
              <Box component="img" src={logoBlanco} alt="" sx={{ width: 26, height: 26, opacity: 0.9 }} />
              <Typography variant="subtitle1" sx={{ color: 'common.white' }}>
                Balance Legal CR
              </Typography>
            </Box>
            <Typography variant="body2" sx={{ color: 'secondary.main', fontWeight: 600 }}>
              {`© ${new Date().getFullYear()}`}
            </Typography>
          </Grid>
          <Grid size={{ xs: 12, md: 4 }} sx={{ textAlign: { xs: 'center', md: 'right' } }}>
            <Typography variant="body2">Luis Solis Duran</Typography>
            <Typography variant="caption" sx={{ color: 'secondary.main' }}>
              {t('footer.role')}
            </Typography>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
}
