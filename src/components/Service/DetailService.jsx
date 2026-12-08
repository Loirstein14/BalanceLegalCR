import { useState, useEffect, useContext } from 'react';
import Paper from '@mui/material/Paper';
import { UserContext } from '../../context/UserContext';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import { money } from '../../i18n/format';
import { useParams, useNavigate, Link } from 'react-router-dom';
import Container from '@mui/material/Container';
import Grid from '@mui/material/Grid';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Chip from '@mui/material/Chip';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import EditIcon from '@mui/icons-material/Edit';
import GavelIcon from '@mui/icons-material/Gavel';
import ServiceService from '../../services/ServiceService';

//fila del detalle
function InfoRow({ label, children }) {
  return (
    <Typography variant="subtitle1" sx={{ mb: 1 }}>
      <Box component="span" sx={{ fontWeight: 'bold' }}>
        {label}:
      </Box>{' '}
      {children}
    </Typography>
  );
}

InfoRow.propTypes = {
  label: PropTypes.string.isRequired,
  children: PropTypes.node,
};

//detalle de un servicio
export function DetailService() {
  const { t } = useTranslation('service');
  const { user, autorize } = useContext(UserContext);
  const routeParams = useParams();
  const navigate = useNavigate();
  const IMG_URL = import.meta.env.VITE_BASE_URL + 'uploads';
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    ServiceService.getServiceById(routeParams.id)
      .then((response) => {
        setData(response.data);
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
              <Box component="img" sx={{ borderRadius: '4%', maxWidth: '100%', height: 'auto' }} alt={data.name} src={`${IMG_URL}/${data.image_path}`} />
            ) : (
              <Box sx={{ borderRadius: '4%', background: 'linear-gradient(135deg, #1A3D6E 0%, #0F2A50 100%)', color: 'secondary.main', height: 280, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <GavelIcon sx={{ fontSize: 96 }} />
              </Box>
            )}
          </Grid>
          <Grid size={{ xs: 12, md: 7 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography variant="h4" component="h1" gutterBottom>
                {data.name}
              </Typography>
              {!data.is_active && <Chip label={t('inactive')} size="small" />}
            </Box>
            <Typography variant="h5" color="primary" gutterBottom>
              {money(data.price)}
            </Typography>
            <Divider sx={{ my: 2 }} />
            <Typography variant="body1" sx={{ mb: 2 }}>
              {data.description}
            </Typography>
            <InfoRow label={t('fields.duration')}>{t('common:hours', { count: data.duration_minutes / 60 })}</InfoRow>
            <InfoRow label={t('fields.modality')}>{t(`modalities.${data.modality}`, { defaultValue: data.modality_name })}</InfoRow>
            <InfoRow label={t('fields.requirements')}>{data.requirements || t('detail.noRequirements')}</InfoRow>
            <InfoRow label={t('fields.branches')}>{data.branches || t('detail.noBranches')}</InfoRow>
          </Grid>
        </Grid>
      )}
      <Box sx={{ mt: 4, display: 'flex', justifyContent: 'center', gap: 2 }}>
        <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => navigate('/service-table')}>
          {t('common:actions.back')}
        </Button>
        {/* solo el administrador modifica */}
        {user && autorize({ requiredRoles: ['Administrador'] }) && (
          <Button variant="contained" startIcon={<EditIcon />} component={Link} to={`/service/update/${routeParams.id}`}>
            {t('common:actions.edit')}
          </Button>
        )}
      </Box>
      </Paper>
    </Container>
  );
}
