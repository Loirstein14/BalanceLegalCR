import React from 'react';
import { useState, useEffect, useContext } from 'react';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import Grid from '@mui/material/Grid';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import PlaceIcon from '@mui/icons-material/Place';
import PhoneIcon from '@mui/icons-material/Phone';
import EmailIcon from '@mui/icons-material/Email';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { Link } from 'react-router-dom';
import PropTypes from 'prop-types';
import fotoLocal from '../../assets/balance-legal-local.jpg';
import logoBlanco from '../../assets/logo-balance-legal-blanco.png';
import { useTranslation } from 'react-i18next';
import { UserContext } from '../../context/UserContext';
import ProductService from '../../services/ProductService';
import ServiceService from '../../services/ServiceService';
import BranchService from '../../services/BranchService';
import { ListCardProducts } from '../Product/ListCardProducts';
import { ListCardServices } from '../Service/ListCardServices';

//botones del inicio según quién entra
const actions = {
  guest: [
    { key: 'signup', link: '/user/create', variant: 'contained' },
    { key: 'login', link: '/user/login', variant: 'outlined' },
  ],
  Cliente: [
    { key: 'book', link: '/appointment/create', variant: 'contained' },
    { key: 'myAppointments', link: '/appointment', variant: 'outlined' },
  ],
  Encargado: [
    { key: 'dashboard', link: '/dashboard', variant: 'contained' },
    { key: 'agenda', link: '/agenda', variant: 'outlined' },
  ],
  Administrador: [
    { key: 'dashboard', link: '/dashboard', variant: 'contained' },
    { key: 'reports', link: '/report', variant: 'outlined' },
  ],
};

SectionTitle.propTypes = {
  title: PropTypes.string,
  text: PropTypes.string,
  link: PropTypes.string,
  linkText: PropTypes.string,
};
//título de cada sección con su enlace al catálogo
function SectionTitle({ title, text, link, linkText }) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 1, mt: 5 }}>
      <Box>
        <Typography variant="h4" component="h2" color="primary" sx={{ fontWeight: 'bold' }}>
          {title}
        </Typography>
        <Typography color="text.secondary">{text}</Typography>
      </Box>
      {link && (
        <Button component={Link} to={link} endIcon={<ArrowForwardIcon />}>
          {linkText}
        </Button>
      )}
    </Box>
  );
}

//página pública con el negocio sus servicios productos y sucursales
export function Home() {
  const { t } = useTranslation('home');
  const { decodeToken } = useContext(UserContext);
  const userData = decodeToken();
  //el rol decide los botones y sin sesión es invitado
  const roleButtons = actions[userData?.rol?.name] || actions.guest;

  const [services, setServices] = useState([]);
  const [products, setProducts] = useState([]);
  const [branches, setBranches] = useState([]);
  useEffect(() => {
    //las tres consultas son públicas y van al mismo tiempo
    Promise.all([ServiceService.getServices(), ProductService.getProducts(), BranchService.getBranches()])
      .then(([serviceResponse, productResponse, branchResponse]) => {
        setServices(serviceResponse.data.filter((item) => Number(item.is_active) === 1));
        //los 3 productos más vendidos
        setProducts([...productResponse.data].sort((a, b) => Number(b.sold) - Number(a.sold)).slice(0, 3));
        setBranches(branchResponse.data.filter((item) => Number(item.is_active) === 1));
      })
      .catch((error) => console.log(error));
  }, []);

  return (
    <>
      {/* portada con la foto del local desenfocada */}
      <Box
        sx={{
          position: 'relative',
          overflow: 'hidden',
          mx: 'calc(50% - 50vw)', //que ocupe todo el ancho
          mt: -2, //pegado al encabezado
          minHeight: '62vh',
          display: 'flex',
          alignItems: 'center',
        }}
      >
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `url(${fotoLocal})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center 40%',
            filter: 'blur(3px)',
            transform: 'scale(1.04)', //para que no salgan bordes claros por el desenfoque
          }}
        />
        {/* capa azul del local para que se lea el texto */}
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(180deg, rgba(15, 42, 80, 0.72) 0%, rgba(15, 42, 80, 0.48) 55%, rgba(15, 42, 80, 0.78) 100%)',
          }}
        />
        <Container sx={{ py: 6, position: 'relative', textAlign: 'center' }} maxWidth="md">
          <Box component="img" src={logoBlanco} alt={t('common:logoAlt')} sx={{ width: 120, height: 120, filter: 'drop-shadow(0 2px 8px rgba(0, 0, 0, 0.6))' }} />
          <Typography variant="overline" sx={{ display: 'block', color: 'secondary.main', fontSize: '0.8rem', letterSpacing: '0.25em', mt: 1 }}>
            {t('overline')}
          </Typography>
          <Typography component="h1" variant="h3" gutterBottom sx={{ fontWeight: 'bold', color: 'common.white', textShadow: '0 2px 4px rgba(0, 0, 0, 0.9), 0 4px 16px rgba(0, 0, 0, 0.8)' }}>
            Balance Legal CR
          </Typography>
          <Typography variant="h6" sx={{ color: 'grey.100', textShadow: '0 1px 3px rgba(0, 0, 0, 0.9), 0 2px 12px rgba(0, 0, 0, 0.8)' }}>
            {t('intro')}
          </Typography>
          <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2, mt: 4, flexWrap: 'wrap' }}>
            {roleButtons.map((item) => (
              <Button
                key={item.key}
                component={Link}
                to={item.link}
                variant={item.variant}
                size="large"
                sx={item.variant === 'outlined' ? { color: 'common.white', borderColor: 'common.white' } : { bgcolor: 'common.white', color: 'primary.main', '&:hover': { bgcolor: 'grey.200' } }}
              >
                {t(`actions.${item.key}`)}
              </Button>
            ))}
          </Box>
        </Container>
      </Box>

      {/* quiénes somos */}
      <Box sx={{ mt: 5, textAlign: 'center', maxWidth: 900, mx: 'auto' }}>
        <Typography variant="h4" component="h2" color="primary" sx={{ fontWeight: 'bold' }} gutterBottom>
          {t('about.title')}
        </Typography>
        <Typography color="text.secondary">{t('about.text')}</Typography>
      </Box>

      <SectionTitle title={t('services.title')} text={t('services.text')} link="/service" linkText={t('services.link')} />
      <ListCardServices data={services} />

      <SectionTitle title={t('products.title')} text={t('products.text')} link="/product" linkText={t('products.link')} />
      <ListCardProducts data={products} />

      {/* sucursales con sus datos de contacto */}
      <SectionTitle title={t('branches.title')} text={t('branches.text')} />
      <Grid container spacing={3} sx={{ p: 2, mb: 4 }}>
        {branches.map((item) => (
          <Grid size={{ xs: 12, sm: 6, md: 3 }} key={item.id}>
            <Card variant="outlined" sx={{ height: '100%', borderTop: 4, borderTopColor: 'primary.main' }}>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  {item.name}
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, mb: 1, color: 'text.secondary' }}>
                  <PlaceIcon fontSize="small" />
                  <Typography variant="body2">{item.address}</Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 1, mb: 1, color: 'text.secondary' }}>
                  <PhoneIcon fontSize="small" />
                  <Typography variant="body2">{item.phone}</Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 1, color: 'text.secondary' }}>
                  <EmailIcon fontSize="small" />
                  <Typography variant="body2" sx={{ wordBreak: 'break-all' }}>
                    {item.email}
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </>
  );
}
