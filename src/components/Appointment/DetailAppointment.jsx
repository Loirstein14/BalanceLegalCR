import React from 'react';
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Container from '@mui/material/Container';
import Paper from '@mui/material/Paper';
import Grid from '@mui/material/Grid';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Divider from '@mui/material/Divider';
import Chip from '@mui/material/Chip';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Button from '@mui/material/Button';
import QuestionAnswerIcon from '@mui/icons-material/QuestionAnswer';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AppointmentService from '../../services/AppointmentService';
import { useTranslation } from 'react-i18next';
import { ChangeStatus } from './Form/ChangeStatus';

//detalle de una reserva
export function DetailAppointment() {
  const routeParams = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation('appointment');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AppointmentService.getAppointmentById(routeParams.id)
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

  //las respuestas Sí y No se guardan en español y se muestran en el idioma activo
  const yesNo = (answer) => {
    if (answer === 'Sí') return t('common:actions.yes');
    if (answer === 'No') return t('common:actions.no');
    return answer;
  };

  //fila del detalle
  const field = (label, value) => (
    <Typography variant="body1" sx={{ mb: 0.5 }}>
      <Box component="span" sx={{ fontWeight: 'bold' }}>
        {label}:
      </Box>{' '}
      {value}
    </Typography>
  );

  return (
    <Container component="main" maxWidth="md" sx={{ mt: 4, mb: 2 }}>
      {data && (
        <Paper elevation={3} sx={{ p: { xs: 2, md: 4 } }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
            <Typography variant="h5" component="h1" color="secondary" sx={{ fontWeight: 'bold' }}>
              {t('detail.title', { id: data.id })}
            </Typography>
            {/* el color del estado viene de la BD */}
            <Chip
              label={t(`common:appointmentStatus.${data.status_id}`, { defaultValue: data.status })}
              sx={{ backgroundColor: data.status_color, color: 'common.white', fontWeight: 'bold' }}
            />
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {t('detail.created', { date: data.created_date })}
          </Typography>
          <Divider sx={{ mb: 2 }} />

          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6 }}>
              {field(t('fields.date'), data.appointment_date)}
              {field(t('fields.time'), data.time_range)}
              {field(t('fields.branch'), data.branch)}
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              {field(t('fields.service'), data.service)}
              {field(t('fields.lawyer'), data.provider)}
              {field(t('fields.client'), data.client)}
              {field(t('fields.email'), data.client_email)}
              {/* lo llena la tarea programada un día antes */}
              {field(t('fields.reminder'), data.reminder_sent ? t('detail.reminderSent', { date: data.reminder_sent }) : t('detail.reminderPending'))}
            </Grid>
          </Grid>
          {data.cancellation_reason && field(t('fields.cancellationReason'), data.cancellation_reason)}

          <Divider sx={{ my: 2 }} />
          {/* al guardar se pinta la reserva con el estado nuevo */}
          <ChangeStatus appointment={data} onChanged={setData} />

          <Divider sx={{ my: 2 }} />
          <Typography variant="h6" gutterBottom>
            {t('detail.questions')}
          </Typography>
          <List>
            {data.answers &&
              data.answers.map((item) => (
                <ListItem key={item.id} alignItems="flex-start" disableGutters>
                  <ListItemIcon sx={{ minWidth: 36, mt: 0.5 }}>
                    <QuestionAnswerIcon color="secondary" />
                  </ListItemIcon>
                  <ListItemText
                    primary={t(`questions.${item.question_id}`, { defaultValue: item.question })}
                    secondary={yesNo(item.answer)}
                  />
                </ListItem>
              ))}
          </List>
        </Paper>
      )}
      <Box sx={{ mt: 4, display: 'flex', justifyContent: 'center' }}>
        <Button
          variant="contained"
          color="primary"
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate(-1)}
        >
          {t('common:actions.back')}
        </Button>
      </Box>
    </Container>
  );
}
