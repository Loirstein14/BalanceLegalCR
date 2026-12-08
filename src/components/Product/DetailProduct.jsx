import React from 'react';
import Paper from '@mui/material/Paper';
import { useState, useEffect, useContext } from 'react';
import { UserContext } from '../../context/UserContext';
import { useParams, useNavigate, Link } from 'react-router-dom';
import Container from '@mui/material/Container';
import Grid from '@mui/material/Grid';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import EditIcon from '@mui/icons-material/Edit';
import DescriptionIcon from '@mui/icons-material/Description';
import ProductService from '../../services/ProductService';
import { useTranslation } from 'react-i18next';
import { money } from '../../i18n/format';

//detalle de un producto
export function DetailProduct() {
  const { t } = useTranslation('product');
  const { user, autorize } = useContext(UserContext);
  const routeParams = useParams();
  const navigate = useNavigate();
  //url de las imágenes que están en el API
  const BASE_URL = import.meta.env.VITE_BASE_URL + 'uploads';
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    ProductService.getProductById(routeParams.id)
      .then((response) => {
        console.log(response.data);
        setData(response.data);
        setError(response.error);
        setLoaded(true);
      })
      .catch((error) => {
        console.log(error);
        setError(error);
        setLoaded(true);
      });
  }, [routeParams.id]);

  if (!loaded) return <p>{t('common:loading')}</p>;
  if (error) return <p>{t('common:error', { message: error.message })}</p>;

  return (
    <Container sx={{ mt: 4, mb: 2 }}>
      <Paper sx={{ p: { xs: 2, md: 4 } }}>
      {data && (
        <Grid container spacing={4}>
          <Grid size={{ xs: 12, md: 5 }}>
            {data.image_path ? (
              <Box
                component="img"
                sx={{ borderRadius: '4%', maxWidth: '100%', height: 'auto' }}
                alt={data.name}
                src={`${BASE_URL}/${data.image_path}`}
              />
            ) : (
              //si todavía no tiene imagen se pone un ícono
              <Box sx={{ borderRadius: '4%', background: 'linear-gradient(135deg, #1A3D6E 0%, #0F2A50 100%)', color: 'secondary.main', height: 280, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <DescriptionIcon sx={{ fontSize: 96 }} />
              </Box>
            )}
          </Grid>
          <Grid size={{ xs: 12, md: 7 }}>
            <Typography variant="h4" component="h1" gutterBottom>
              {data.name}
            </Typography>
            <Typography variant="subtitle1" color="text.secondary" gutterBottom>
              {t(`categories.${data.category_id}`, { defaultValue: data.category })}
            </Typography>
            <Typography variant="h5" color="primary" gutterBottom>
              {money(data.price)}
            </Typography>
            <Divider sx={{ my: 2 }} />
            <Typography variant="body1" sx={{ mb: 2 }}>
              {data.description}
            </Typography>
            <Typography variant="subtitle1">
              <Box component="span" sx={{ fontWeight: 'bold' }}>
                {t('fields.deliveryFormat')}:
              </Box>{' '}
              {t(`deliveryFormats.${data.delivery_format_code}`)}
            </Typography>
            <Typography variant="subtitle1">
              <Box component="span" sx={{ fontWeight: 'bold' }}>
                {t('fields.deliveryTime')}:
              </Box>{' '}
              {t('detail.businessDays', { count: Number(data.delivery_days) })}
            </Typography>
          </Grid>
        </Grid>
      )}
      <Box sx={{ mt: 4, display: 'flex', justifyContent: 'center', gap: 2 }}>
        <Button
          variant="contained"
          color="primary"
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate(-1)}
        >
          {t('common:actions.back')}
        </Button>
        {/* solo el administrador modifica */}
        {user && autorize({ requiredRoles: ['Administrador'] }) && (
          <Button variant="contained" startIcon={<EditIcon />} component={Link} to={`/product/update/${routeParams.id}`}>
            {t('common:actions.edit')}
          </Button>
        )}
      </Box>
      </Paper>
    </Container>
  );
}