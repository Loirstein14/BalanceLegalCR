import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import Container from '@mui/material/Container';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import EditIcon from '@mui/icons-material/Edit';
import StoreIcon from '@mui/icons-material/Store';
import EventIcon from '@mui/icons-material/Event';
import ScheduleIcon from '@mui/icons-material/Schedule';
import ScheduleService from '../../services/ScheduleService';
import { useTranslation } from 'react-i18next';

//detalle de un horario
export function DetailSchedule() {
  const routeParams = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation('schedule');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    ScheduleService.getScheduleById(routeParams.id)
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
    <Container component="main" maxWidth="sm" sx={{ mt: 4, mb: 2 }}>
      {data && (
        <Paper variant="outlined" sx={{ p: 3 }}>
          <Typography variant="h5" component="h1" gutterBottom>
            {t('detail.title')}
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
            <StoreIcon color="primary" />
            <Typography variant="subtitle1">{data.branch}</Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
            <EventIcon color="primary" />
            <Typography variant="subtitle1">{data.date_text}</Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <ScheduleIcon color="primary" />
            <Typography variant="subtitle1">
              {t('common:range.timeRange', { start: data.start_time, end: data.end_time })}
            </Typography>
          </Box>
        </Paper>
      )}
      <Box sx={{ mt: 4, display: 'flex', justifyContent: 'center', gap: 2 }}>
        <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => navigate('/schedule-table')}>
          {t('common:actions.back')}
        </Button>
        <Button variant="contained" startIcon={<EditIcon />} component={Link} to={`/schedule/update/${routeParams.id}`}>
          {t('common:actions.edit')}
        </Button>
      </Box>
    </Container>
  );
}
