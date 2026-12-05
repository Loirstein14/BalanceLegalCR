import { useEffect, useState } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Typography from '@mui/material/Typography';
import FormControl from '@mui/material/FormControl';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import { FormHelperText } from '@mui/material';
import EventRepeatIcon from '@mui/icons-material/EventRepeat';
import { useForm, Controller } from 'react-hook-form';
import * as yup from 'yup';
import { yupResolver } from '@hookform/resolvers/yup';
import toast from 'react-hot-toast';
import PropTypes from 'prop-types';
import { format } from 'date-fns';
import { useTranslation } from 'react-i18next';
import AppointmentService from '../../../services/AppointmentService';
import ServiceService from '../../../services/ServiceService';
import { SelectBranchService } from './SelectBranchService';
import { SelectAvailableHour } from './SelectAvailableHour';

RescheduleAppointment.propTypes = {
  appointment: PropTypes.object,
  onChanged: PropTypes.func,
};
//el encargado cambia la fecha la hora o el servicio
export function RescheduleAppointment({ appointment, onChanged }) {
  const { t } = useTranslation('appointment');
  const [open, setOpen] = useState(false);
  const today = format(new Date(), 'yyyy-MM-dd');

  const rescheduleSchema = yup.object({
    service_id: yup.number().typeError(t('validation.serviceSelect')).required(t('validation.serviceRequired')),
    date: yup
      .string()
      .required(t('common:range.dateRequired'))
      .test('fecha-no-pasada', t('common:range.datePast'), (value) => !value || value >= today),
    start_time: yup.string().required(t('validation.timeRequired')),
  });
  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    //arranca con los datos actuales de la cita
    defaultValues: {
      service_id: appointment.service_id,
      date: appointment.date_value,
      start_time: '',
    },
    resolver: yupResolver(rescheduleSchema),
  });

  //servicios que da la sucursal de la cita
  const [services, setServices] = useState([]);
  useEffect(() => {
    if (!open) return;
    ServiceService.getServicesByBranch(appointment.branch_id)
      .then((response) => setServices(response.data))
      .catch((error) => console.log(error));
  }, [open, appointment.branch_id]);

  //horas libres sin contar la misma reserva
  const date = watch('date');
  const serviceId = watch('service_id');
  const ready = open && Boolean(serviceId) && Boolean(date) && date >= today;
  const [hours, setHours] = useState([]);
  const [hoursMessage, setHoursMessage] = useState('');
  useEffect(() => {
    setValue('start_time', '');
    if (!ready) return;
    let active = true;
    AppointmentService.getRescheduleHours(appointment.id, date, serviceId)
      .then((response) => {
        if (active) {
          setHours(response.data);
          setHoursMessage('');
        }
      })
      .catch((error) => {
        if (active) {
          setHours([]);
          setHoursMessage(typeof error.response?.data === 'string' ? error.response.data : t('messages.hoursError'));
        }
      });
    return () => {
      active = false;
    };
  }, [ready, date, serviceId, appointment.id, setValue, t]);

  //solo pendiente confirmada o reprogramada
  if (![1, 2, 3].includes(Number(appointment.status_id))) return null;

  const onSubmit = (DataForm) => {
    const body = { id: appointment.id, ...DataForm };
    AppointmentService.rescheduleAppointment(body)
      .then((response) => {
        toast.success(
          t('reschedule.done', {
            id: response.data.id,
            date: response.data.appointment_date,
            time: response.data.time_range,
          }),
          { duration: 5000, position: 'top-center' },
        );
        setOpen(false);
        onChanged(response.data);
      })
      .catch((error) => {
        console.log(error);
        toast.error(
          typeof error.response?.data === 'string' && error.response.data ? error.response.data : t('reschedule.error'),
          { duration: 6000 },
        );
      });
  };

  return (
    <>
      <Button variant="outlined" color="secondary" startIcon={<EventRepeatIcon />} onClick={() => setOpen(true)}>
        {t('reschedule.open')}
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <DialogTitle>{t('reschedule.title')}</DialogTitle>
          <DialogContent>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              {t('reschedule.rules')}
            </Typography>
            <FormControl variant="standard" fullWidth sx={{ mb: 2 }}>
              <Controller
                name="service_id"
                control={control}
                render={({ field }) => <SelectBranchService field={field} data={services} />}
              />
              <FormHelperText error={Boolean(errors.service_id)}>
                {errors.service_id ? errors.service_id.message : ' '}
              </FormHelperText>
            </FormControl>
            <FormControl variant="standard" fullWidth sx={{ mb: 2 }}>
              <Controller
                name="date"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    label={t('reschedule.newDate')}
                    type="date"
                    slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: today } }}
                    error={Boolean(errors.date)}
                    helperText={errors.date ? errors.date.message : ' '}
                  />
                )}
              />
            </FormControl>
            <FormControl variant="standard" fullWidth>
              <Controller
                name="start_time"
                control={control}
                render={({ field }) => (
                  <SelectAvailableHour field={field} data={ready ? hours : []} disabled={!ready || hours.length === 0} />
                )}
              />
              <FormHelperText error={Boolean(errors.start_time)}>
                {errors.start_time ? errors.start_time.message : hoursMessage || ' '}
              </FormHelperText>
            </FormControl>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpen(false)}>{t('common:actions.cancel')}</Button>
            <Button type="submit" variant="contained" color="secondary">
              {t('common:actions.save')}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </>
  );
}
