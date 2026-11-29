import React from 'react';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import Grid from '@mui/material/Grid';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardContent from '@mui/material/CardContent';
import Box from '@mui/material/Box';
import InventoryIcon from '@mui/icons-material/Inventory';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import EventNoteIcon from '@mui/icons-material/EventNote';
import { Link } from 'react-router-dom';
import fotoLocal from '../../assets/balance-legal-local.jpg';
import logoBlanco from '../../assets/logo-balance-legal-blanco.png';
import { useTranslation } from 'react-i18next';

//accesos rápidos a las secciones con la llave del texto
const sections = [
  { key: 'products', link: '/product', icon: <InventoryIcon fontSize="large" /> },
  { key: 'invoices', link: '/invoice', icon: <ReceiptLongIcon fontSize="large" /> },
  { key: 'appointments', link: '/appointment', icon: <EventNoteIcon fontSize="large" /> },
];

export function Home() {
  const { t } = useTranslation('home');
  return (
    //fondo con la foto del local desenfocada
    <Box
      sx={{
        position: 'relative',
        overflow: 'hidden',
        mx: 'calc(50% - 50vw)', //que ocupe todo el ancho
        mt: -2, //pegado al encabezado
        mb: -9, //que llegue hasta el footer
        minHeight: 'calc(100vh - 64px)',
        display: 'flex',
        alignItems: 'center',
        pb: 9,
      }}
    >
      {/* capa con la foto del local */}
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `url(${fotoLocal})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center 40%',
          filter: 'blur(2px)',
          transform: 'scale(1.04)', //para que no salgan bordes claros por el desenfoque
        }}
      />
      {/* capa de sombra para que se lea el texto */}
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse at center, rgba(0, 0, 0, 0.72) 0%, rgba(0, 0, 0, 0.55) 45%, rgba(0, 0, 0, 0.30) 100%)',
        }}
      />
      <Container sx={{ py: 6, position: 'relative' }} maxWidth="md">
        <Box sx={{ textAlign: 'center', mb: 5 }}>
          <Box component="img" src={logoBlanco} alt={t('common:logoAlt')} sx={{ width: 140, height: 140, filter: 'drop-shadow(0 2px 8px rgba(0, 0, 0, 0.6))' }} />
          <Typography component="h1" variant="h3" gutterBottom sx={{ fontWeight: 'bold', color: 'common.white', textShadow: '0 2px 4px rgba(0, 0, 0, 0.9), 0 4px 16px rgba(0, 0, 0, 0.8)' }}>
            Balance Legal CR
          </Typography>
          <Typography variant="h6" sx={{ color: 'grey.100', textShadow: '0 1px 3px rgba(0, 0, 0, 0.9), 0 2px 12px rgba(0, 0, 0, 0.8)' }}>
            {t('intro')}
          </Typography>
        </Box>
        <Grid container spacing={3}>
          {sections.map((item) => (
            <Grid size={{ xs: 12, sm: 4 }} key={item.key}>
              <Card sx={{ height: '100%', backgroundColor: 'rgba(255, 255, 255, 0.92)' }}>
                <CardActionArea component={Link} to={item.link} sx={{ height: '100%' }}>
                  <CardContent sx={{ textAlign: 'center' }}>
                    <Box sx={{ color: 'primary.main' }}>{item.icon}</Box>
                    <Typography variant="h6" gutterBottom>
                      {t(`sections.${item.key}.title`)}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {t(`sections.${item.key}.text`)}
                    </Typography>
                  </CardContent>
                </CardActionArea>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  );
}
