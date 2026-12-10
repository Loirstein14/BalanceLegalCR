import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import EventBusyIcon from '@mui/icons-material/EventBusy';
import { useForm, Controller } from 'react-hook-form';
import * as yup from 'yup';
import { yupResolver } from '@hookform/resolvers/yup';
import toast from 'react-hot-toast';
import PropTypes from 'prop-types';
import AppointmentService from '../../../services/AppointmentService';
import { useTranslation } from 'react-i18next';

CancelAppointment.propTypes = {
  appointment: PropTypes.object,
  onChanged: PropTypes.func,
};
//el cliente cancela su reserva hasta 24 horas antes
export function CancelAppointment({ appointment, onChanged }) {
  const { t } = useTranslation('appointment');
  const cancelSchema = yup.object({
    cancellation_reason: yup
      .string()
      .trim()
      .required(t('validation.reasonRequired'))
      .min(5, t('validation.reasonMin'))
      .max(255, t('validation.reasonMax')),
  });
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: { cancellation_reason: '' },
    resolver: yupResolver(cancelSchema),
  });

  //completada cancelada y no asistió ya no se cancelan
  if ([4, 5, 6].includes(Number(appointment.status_id))) {
    return (
      <Typography variant="body2" color="text.secondary">
        {t('status.final', { status: t(`common:appointmentStatus.${appointment.status_id}`, { defaultValue: appointment.status }) })}
      </Typography>
    );
  }

  const onSubmit = (DataForm) => {
    AppointmentService.cancelAppointment({ id: appointment.id, cancellation_reason: DataForm.cancellation_reason })
      .then((response) => {
        toast.success(t('cancel.done', { id: appointment.id }), { duration: 4000, position: 'top-center' });
        onChanged(response.data);
      })
      .catch((error) => {
        console.log(error);
        //la regla de las 24 horas la revisa el API
        toast.error(typeof error.response?.data === 'string' ? error.response.data : t('status.error'), {
          duration: 6000,
        });
      });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <Typography variant="h6" gutterBottom>
        {t('cancel.title')}
      </Typography>
      <Grid container spacing={2} sx={{ alignItems: 'flex-start' }}>
        <Grid size={{ xs: 12, sm: 8 }}>
          <Controller
            name="cancellation_reason"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                fullWidth
                size="small"
                label={t('fields.cancellationReason')}
                error={!!errors.cancellation_reason}
                helperText={errors.cancellation_reason ? errors.cancellation_reason.message : ' '}
              />
            )}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Button type="submit" variant="outlined" color="error" startIcon={<EventBusyIcon />} fullWidth>
            {t('cancel.submit')}
          </Button>
        </Grid>
      </Grid>
      <Typography variant="body2" color="text.secondary">
        {t('cancel.rules')}
      </Typography>
    </form>
  );
}
