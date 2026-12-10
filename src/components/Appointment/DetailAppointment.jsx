import React from 'react';
import { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Container from '@mui/material/Container';
import Paper from '@mui/material/Paper';
import Grid from '@mui/material/Grid';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Divider from '@mui/material/Divider';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Button from '@mui/material/Button';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import PrintIcon from '@mui/icons-material/Print';
import QuestionAnswerIcon from '@mui/icons-material/QuestionAnswer';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AppointmentService from '../../services/AppointmentService';
import { useTranslation } from 'react-i18next';
import { StatusChip } from '../Common/StatusChip';
import { ChangeStatus } from './Form/ChangeStatus';
import { CancelAppointment } from './Form/CancelAppointment';
import { RescheduleAppointment } from './Form/RescheduleAppointment';
import { money } from '../../i18n/format';
import { UserContext } from '../../context/UserContext';

//detalle de una reserva
export function DetailAppointment() {
  const routeParams = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation('appointment');
  const { autorize } = useContext(UserContext);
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
    <Container maxWidth="md" sx={{ mt: 4, mb: 2 }}>
      {data && (
        <Paper elevation={3} sx={{ p: { xs: 2, md: 4 } }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
            <Typography variant="h5" component="h1" color="primary" sx={{ fontWeight: 'bold' }}>
              {t('detail.title', { id: data.id })}
            </Typography>
            {/* el color del estado viene de la BD */}
            <StatusChip
              size="medium"
              label={t(`common:appointmentStatus.${data.status_id}`, { defaultValue: data.status })}
              color={data.status_color}
            />
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {t('detail.created', { date: data.created_date })}
          </Typography>
          <Divider sx={{ mb: 2 }} />

          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Typography variant="overline" sx={{ color: 'secondary.dark', display: 'block', mb: 0.5 }}>
                {t('detail.clientSection')}
              </Typography>
              {field(t('fields.client'), data.client)}
              {field(t('fields.idNumber'), data.client_id_number)}
              {field(t('fields.email'), data.client_email)}
              {field(t('fields.phone'), data.client_phone)}
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Typography variant="overline" sx={{ color: 'secondary.dark', display: 'block', mb: 0.5 }}>
                {t('detail.appointmentSection')}
              </Typography>
              {field(t('fields.date'), data.appointment_date)}
              {field(t('fields.time'), data.time_range)}
              {field(t('fields.service'), data.service)}
              {field(t('fields.modality'), t(`service:modalities.${data.modality}`, { defaultValue: data.modality }))}
              {field(t('fields.duration'), t('common:hours', { count: data.duration_minutes / 60 }))}
              {field(t('fields.lawyer'), data.provider)}
            </Grid>
            <Grid size={12}>
              {field(t('fields.branch'), `${data.branch} · ${data.branch_address} · ${data.branch_phone}`)}
              {/* lo llena la tarea programada un día antes */}
              {field(t('fields.reminder'), data.reminder_sent ? t('detail.reminderSent', { date: data.reminder_sent }) : t('detail.reminderPending'))}
              {field(t('fields.notes'), data.notes || t('detail.noNotes'))}
              {data.cancellation_reason && field(t('fields.cancellationReason'), data.cancellation_reason)}
            </Grid>
          </Grid>

          {/* proforma o factura de la reserva */}
          {data.invoice && (
            <>
              <Divider sx={{ my: 2 }} />
              <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
                <Typography variant="h6">{t('detail.invoiceSection')}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {t('detail.invoiceInfo', {
                    number: data.invoice.number,
                    status: t(`common:invoiceStatus.${data.invoice.status_id}`, { defaultValue: data.invoice.status }),
                  })}
                </Typography>
              </Box>
              <Table size="small" sx={{ mt: 1 }}>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 'bold' }}>{t('detail.description')}</TableCell>
                    <TableCell align="center" sx={{ fontWeight: 'bold' }}>{t('detail.quantity')}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 'bold' }}>{t('detail.unitPrice')}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 'bold' }}>{t('detail.lineTotal')}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.invoice.items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>{item.description}</TableCell>
                      <TableCell align="center">{item.quantity}</TableCell>
                      <TableCell align="right">{money(item.unit_price)}</TableCell>
                      <TableCell align="right">{money(item.line_subtotal)}</TableCell>
                    </TableRow>
                  ))}
                  <TableRow>
                    <TableCell colSpan={3} align="right">{t('detail.subtotal')}</TableCell>
                    <TableCell align="right">{money(data.invoice.subtotal)}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell colSpan={3} align="right">{t('detail.tax', { rate: Number(data.invoice.tax_rate) })}</TableCell>
                    <TableCell align="right">{money(data.invoice.tax_total)}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell colSpan={3} align="right" sx={{ fontWeight: 'bold' }}>{t('detail.total')}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 'bold' }}>{money(data.invoice.total)}</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </>
          )}

          {/* el encargado cambia el estado y el cliente solo cancela */}
          {autorize({ requiredRoles: ['Encargado'] }) && (
            //panel lavanda con las acciones del encargado
            <Box className="no-print" sx={{ mt: 3, p: 2.5, borderRadius: 2, bgcolor: 'rgba(171, 176, 244, 0.12)', border: '1px solid', borderColor: 'secondary.light' }}>
              {/* al guardar se pinta la reserva con el estado nuevo */}
              <ChangeStatus appointment={data} onChanged={setData} />
              {/* la key reinicia el formulario con la fecha nueva */}
              <Box sx={{ mt: 2 }}>
                <RescheduleAppointment
                  key={`${data.date_value}-${data.start_time}-${data.service_id}`}
                  appointment={data}
                  onChanged={setData}
                />
              </Box>
            </Box>
          )}
          {autorize({ requiredRoles: ['Cliente'] }) && (
            <Box className="no-print" sx={{ mt: 3, p: 2.5, borderRadius: 2, bgcolor: 'rgba(171, 176, 244, 0.12)', border: '1px solid', borderColor: 'secondary.light' }}>
              <CancelAppointment appointment={data} onChanged={setData} />
            </Box>
          )}

          <Divider sx={{ my: 2 }} />
          <Typography variant="h6" gutterBottom>
            {t('detail.questions')}
          </Typography>
          <List>
            {data.answers &&
              data.answers.map((item) => (
                <ListItem key={item.id} alignItems="flex-start" disableGutters>
                  <ListItemIcon sx={{ minWidth: 36, mt: 0.5 }}>
                    <QuestionAnswerIcon sx={{ color: 'secondary.dark' }} />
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
      <Box className="no-print" sx={{ mt: 4, display: 'flex', justifyContent: 'center', gap: 2 }}>
        <Button variant="outlined" color="primary" startIcon={<PrintIcon />} onClick={() => window.print()}>
          {t('detail.print')}
        </Button>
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
