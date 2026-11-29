import { useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import { FormHelperText } from '@mui/material';
import SaveIcon from '@mui/icons-material/Save';
import { useForm, Controller } from 'react-hook-form';
import * as yup from 'yup';
import { yupResolver } from '@hookform/resolvers/yup';
import toast from 'react-hot-toast';
import PropTypes from 'prop-types';
import AppointmentService from '../../../services/AppointmentService';
import { useTranslation } from 'react-i18next';

ChangeStatus.propTypes = {
  appointment: PropTypes.object,
  onChanged: PropTypes.func,
};
//cambiar el estado de la reserva
export function ChangeStatus({ appointment, onChanged }) {
  const { t } = useTranslation('appointment');
  const [statuses, setStatuses] = useState([]);
  useEffect(() => {
    AppointmentService.getStatuses()
      .then((response) => setStatuses(response.data))
      .catch((error) => console.log(error));
  }, []);

  //el motivo solo se pide si se cancela
  const statusSchema = yup.object({
    status_id: yup.number().typeError(t('validation.statusSelect')).required(t('validation.statusRequired')),
    cancellation_reason: yup
      .string()
      .trim()
      .when('status_id', {
        is: 5,
        then: (schema) =>
          schema
            .required(t('validation.reasonRequired'))
            .min(5, t('validation.reasonMin'))
            .max(255, t('validation.reasonMax')),
      }),
  });
  const {
    control,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: { status_id: '', cancellation_reason: '' },
    resolver: yupResolver(statusSchema),
  });
  const statusId = watch('status_id');

  //completada cancelada y no asistió ya no cambian
  if ([4, 5, 6].includes(Number(appointment.status_id))) {
    return (
      <Typography variant="body2" color="text.secondary">
        {t('status.final', { status: t(`common:appointmentStatus.${appointment.status_id}`, { defaultValue: appointment.status }) })}
      </Typography>
    );
  }

  const onSubmit = (DataForm) => {
    const body = {
      id: appointment.id,
      status_id: DataForm.status_id,
      cancellation_reason: DataForm.status_id === 5 ? DataForm.cancellation_reason : null,
    };
    AppointmentService.updateStatus(body)
      .then((response) => {
        toast.success(
          t('status.changed', {
            id: appointment.id,
            status: t(`common:appointmentStatus.${response.data.status_id}`, { defaultValue: response.data.status }),
          }),
          {
          duration: 4000,
          position: 'top-center',
        });
        reset();
        onChanged(response.data);
      })
      .catch((error) => {
        console.log(error);
        toast.error(
          typeof error.response?.data === 'string' && error.response.data
            ? error.response.data
            : t('status.error'),
          { duration: 6000 },
        );
      });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <Typography variant="h6" gutterBottom>
        {t('status.title')}
      </Typography>
      <Grid container spacing={2} sx={{ alignItems: 'flex-start' }}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <FormControl fullWidth size="small">
            <Controller
              name="status_id"
              control={control}
              render={({ field }) => (
                <>
                  <InputLabel id="status_id">{t('status.new')}</InputLabel>
                  <Select {...field} labelId="status_id" label={t('status.new')} value={field.value}>
                    {statuses &&
                      statuses.map((status) => (
                        <MenuItem key={status.id} value={status.id}>
                          {/* el color de cada estado viene de la BD */}
                          <Box
                            component="span"
                            sx={{
                              display: 'inline-block',
                              width: 12,
                              height: 12,
                              borderRadius: '50%',
                              backgroundColor: status.color_hex,
                              mr: 1,
                            }}
                          />
                          {t(`common:appointmentStatus.${status.id}`, { defaultValue: status.name })}
                        </MenuItem>
                      ))}
                  </Select>
                </>
              )}
            />
            <FormHelperText error={!!errors.status_id}>
              {errors.status_id ? errors.status_id.message : ' '}
            </FormHelperText>
          </FormControl>
        </Grid>
        {/* el motivo solo sale si se cancela */}
        {statusId === 5 && (
          <Grid size={{ xs: 12, sm: 5 }}>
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
        )}
        <Grid size={{ xs: 12, sm: 3 }}>
          <Button type="submit" variant="contained" color="secondary" startIcon={<SaveIcon />} fullWidth>
            {t('common:actions.save')}
          </Button>
        </Grid>
      </Grid>
      <Typography variant="body2" color="text.secondary">
        {t('status.rules')}
      </Typography>
    </form>
  );
}
