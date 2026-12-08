import { useEffect, useState } from 'react';
import Paper from '@mui/material/Paper';
import FormControl from '@mui/material/FormControl';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import { FormHelperText } from '@mui/material';
import { useForm, Controller } from 'react-hook-form';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import * as yup from 'yup';
import { yupResolver } from '@hookform/resolvers/yup';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { differenceInCalendarDays, eachDayOfInterval, getISODay, parseISO, format } from 'date-fns';
import { dateLocale } from '../../i18n/format';
import BlockService from '../../services/BlockService';
import { useTranslation } from 'react-i18next';
import BranchService from '../../services/BranchService';
import { SelectBranch } from '../Schedule/Form/SelectBranch';
import { SelectHour } from '../Schedule/Form/SelectHour';
import { SelectWeekdays } from '../Schedule/Form/SelectWeekdays';

export function CreateBlock() {
  const navigate = useNavigate();
  const { t } = useTranslation('block');
  //fecha de hoy en aaaa-mm-dd
  const today = new Date().toLocaleDateString('en-CA');
  //validaciones
  const blockSchema = yup.object({
    branch_id: yup
      .number()
      .typeError(t('common:range.branchSelect'))
      .required(t('common:range.branchRequired')),
    //rango de fechas
    start_date: yup
      .string()
      .required(t('common:range.startDateRequired'))
      //la fecha no puede ser antes de hoy
      .test('fecha-no-pasada', t('common:range.startDatePast'), (value) => !value || value >= today),
    end_date: yup
      .string()
      .required(t('common:range.endDateRequired'))
      //se compara con la fecha inicial
      .test('fecha-final', t('common:range.endDateAfter'), function (value) {
        return !value || !this.parent.start_date || value >= this.parent.start_date;
      })
      //máximo 3 meses
      .test('maximo-3-meses', t('common:range.max3Months'), function (value) {
        return (
          !value ||
          !this.parent.start_date ||
          differenceInCalendarDays(parseISO(value), parseISO(this.parent.start_date)) <= 92
        );
      }),
    weekdays: yup.array().min(1, t('common:range.weekdaysMin')),
    start_time: yup.string().required(t('common:range.startTimeRequired')),
    end_time: yup
      .string()
      .required(t('common:range.endTimeRequired'))
      //se compara con la hora inicial
      .test('hora-final', t('common:range.endTimeAfter'), function (value) {
        return !value || !this.parent.start_time || value > this.parent.start_time;
      }),
    reason: yup.string().max(150, t('validation.reasonMax')),
  });
  const {
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: {
      branch_id: '',
      start_date: '',
      end_date: '',
      //por defecto de lunes a viernes
      weekdays: [1, 2, 3, 4, 5],
      start_time: '',
      end_time: '',
      reason: '',
    },
    resolver: yupResolver(blockSchema),
  });

  const [error, setError] = useState('');
  const onError = (errors, e) => console.log(errors, e);

  //vista previa de las fechas que se van a crear
  const [startDate, endDate, weekdays] = watch(['start_date', 'end_date', 'weekdays']);
  const rangeOk =
    Boolean(startDate) &&
    Boolean(endDate) &&
    endDate >= startDate &&
    differenceInCalendarDays(parseISO(endDate), parseISO(startDate)) <= 92;
  //días del rango que caen en los días marcados
  const dates = rangeOk
    ? eachDayOfInterval({ start: parseISO(startDate), end: parseISO(endDate) }).filter((day) =>
        weekdays.includes(getISODay(day)),
      )
    : [];
  //fecha corta para la vista previa
  const shortDate = (day) => format(day, t('common:range.shortDate'), { locale: dateLocale() });

  const onSubmit = (DataForm) => {
    console.log('Formulario:');
    console.log(DataForm);
    try {
      BlockService.createBlock(DataForm)
        .then((response) => {
          if (response.data != null) {
            //el API devuelve los bloqueos creados
            const first = response.data[0];
            const last = response.data[response.data.length - 1];
            toast.success(
              response.data.length === 1
                ? t('messages.createdOne', { branch: first.branch, date: first.date_text, start: first.start_time, end: first.end_time })
                : t('messages.createdMany', { count: response.data.length, branch: first.branch, from: first.date_text, to: last.date_text, start: first.start_time, end: first.end_time }),
              {
                duration: 5000,
                position: 'top-center',
              },
            );
            //citas que se cancelaron por caer en el bloqueo
            const cancelled = response.data.reduce((total, block) => total + block.cancelled_appointments, 0);
            if (cancelled > 0) {
              toast(t('messages.cancelledAppointments', { count: cancelled }), { icon: '⚠️', duration: 6000 });
            }
            return navigate('/block-table');
          }
        })
        .catch((error) => {
          console.log(error);
          //el API manda el mensaje del error
          toast.error(
            typeof error.response?.data === 'string' && error.response.data
              ? error.response.data
              : t('messages.createError'),
            { duration: 6000 },
          );
        });
    } catch (error) {
      console.error(error);
    }
  };

  const [dataBranches, setDataBranches] = useState({});
  const [loadedBranches, setLoadedBranches] = useState(false);
  useEffect(() => {
    BranchService.getBranches()
      .then((response) => {
        console.log(response);
        setDataBranches(response.data);
        setLoadedBranches(true);
      })
      .catch((error) => {
        console.log(error);
        setError(error);
        setLoadedBranches(false);
      });
  }, []);

  if (error) return <p>{t('common:error', { message: error.message })}</p>;
  return (
    //el formulario va en una tarjeta blanca centrada
    <Paper sx={{ p: { xs: 2, md: 4 }, maxWidth: 1100, mx: 'auto' }}>
      <form onSubmit={handleSubmit(onSubmit, onError)} noValidate>
        <Grid container spacing={1}>
          <Grid size={12}>
            <Typography variant="h5" gutterBottom>
              {t('form.createTitle')}
            </Typography>
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <FormControl variant="outlined" fullWidth sx={{ m: 1 }}>
              {loadedBranches && (
                <Controller
                  name="branch_id"
                  control={control}
                  render={({ field }) => <SelectBranch field={field} data={dataBranches} />}
                />
              )}
              <FormHelperText sx={{ color: 'error.main' }}>
                {errors.branch_id ? errors.branch_id.message : ' '}
              </FormHelperText>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, sm: 3 }}>
            <FormControl variant="outlined" fullWidth sx={{ m: 1 }}>
              <Controller
                name="start_date"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    id="start_date"
                    label={t('common:range.from')}
                    type="date"
                    slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: today } }}
                    error={Boolean(errors.start_date)}
                    helperText={errors.start_date ? errors.start_date.message : ' '}
                  />
                )}
              />
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, sm: 3 }}>
            <FormControl variant="outlined" fullWidth sx={{ m: 1 }}>
              <Controller
                name="end_date"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    id="end_date"
                    label={t('common:range.to')}
                    type="date"
                    slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: startDate || today } }}
                    error={Boolean(errors.end_date)}
                    helperText={errors.end_date ? errors.end_date.message : ' '}
                  />
                )}
              />
            </FormControl>
          </Grid>
          <Grid size={12}>
            <FormControl variant="outlined" fullWidth sx={{ m: 1 }}>
              <Controller
                name="weekdays"
                control={control}
                render={({ field }) => <SelectWeekdays field={field} />}
              />
              <FormHelperText sx={{ color: 'error.main' }}>
                {errors.weekdays ? errors.weekdays.message : ' '}
              </FormHelperText>
              {/* cuántos bloqueos se van a crear y en qué fechas */}
              {rangeOk && (
                <Typography variant="body2" color={dates.length > 0 ? 'text.secondary' : 'error.main'}>
                  {dates.length === 0
                    ? t('common:range.noDates')
                    : `${t('form.preview', { count: dates.length })} ` +
                      (dates.length <= 6
                        ? dates.map(shortDate).join(', ')
                        : `${dates.slice(0, 3).map(shortDate).join(', ')} ... ${shortDate(dates[dates.length - 1])}`)}
                </Typography>
              )}
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <FormControl variant="outlined" fullWidth sx={{ m: 1 }}>
              <Controller
                name="start_time"
                control={control}
                render={({ field }) => <SelectHour field={field} id="start_time" label={t('common:range.startTime')} />}
              />
              <FormHelperText sx={{ color: 'error.main' }}>
                {errors.start_time ? errors.start_time.message : ' '}
              </FormHelperText>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <FormControl variant="outlined" fullWidth sx={{ m: 1 }}>
              <Controller
                name="end_time"
                control={control}
                render={({ field }) => <SelectHour field={field} id="end_time" label={t('common:range.endTime')} />}
              />
              <FormHelperText sx={{ color: 'error.main' }}>
                {errors.end_time ? errors.end_time.message : ' '}
              </FormHelperText>
            </FormControl>
          </Grid>
          <Grid size={12}>
            <FormControl variant="outlined" fullWidth sx={{ m: 1 }}>
              <Controller
                name="reason"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    id="reason"
                    label={t('fields.reasonOptional')}
                    error={Boolean(errors.reason)}
                    helperText={errors.reason ? errors.reason.message : ' '}
                  />
                )}
              />
            </FormControl>
          </Grid>
          <Grid size={12}>
            <Button type="submit" variant="contained" color="secondary" sx={{ m: 1 }}>
              {t('common:actions.save')}
            </Button>
            <Button variant="outlined" sx={{ m: 1 }} onClick={() => navigate('/block-table')}>
              {t('common:actions.cancel')}
            </Button>
          </Grid>
        </Grid>
      </form>
    </Paper>
  );
}
