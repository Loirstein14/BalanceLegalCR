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
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import BlockService from '../../services/BlockService';
import { useTranslation } from 'react-i18next';
import BranchService from '../../services/BranchService';
import { SelectBranch } from '../Schedule/Form/SelectBranch';
import { SelectHour } from '../Schedule/Form/SelectHour';

export function UpdateBlock() {
  const navigate = useNavigate();
  const { t } = useTranslation('block');
  const routeParams = useParams();
  const id = routeParams.id || null;
  const [values, setValores] = useState(null);
  useEffect(() => {
    if (id != undefined && !isNaN(Number(id))) {
      BlockService.getBlockById(id)
        .then((response) => {
          console.log(response.data);
          //solo los campos que usa el form
          setValores({
            id: response.data.id,
            branch_id: response.data.branch_id,
            block_date: response.data.block_date,
            start_time: response.data.start_time,
            end_time: response.data.end_time,
            reason: response.data.reason ?? '',
          });
        })
        .catch((error) => {
          console.log(error);
          setError(error);
        });
    }
  }, [id]);
  //fecha de hoy en aaaa-mm-dd
  const today = new Date().toLocaleDateString('en-CA');
  //validaciones
  const blockSchema = yup.object({
    branch_id: yup
      .number()
      .typeError(t('common:range.branchSelect'))
      .required(t('common:range.branchRequired')),
    block_date: yup
      .string()
      .required(t('common:range.dateRequired'))
      //la fecha no puede ser antes de hoy
      .test('fecha-no-pasada', t('common:range.datePast'), (value) => !value || value >= today),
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
    formState: { errors },
  } = useForm({
    defaultValues: {
      branch_id: '',
      block_date: '',
      start_time: '',
      end_time: '',
      reason: '',
    },
    values,
    resolver: yupResolver(blockSchema),
  });

  const [error, setError] = useState('');
  const onError = (errors, e) => console.log(errors, e);

  const onSubmit = (DataForm) => {
    console.log('Formulario:');
    console.log(DataForm);
    try {
      //DataForm ya trae el id porque viene en values
      BlockService.updateBlock(DataForm)
        .then((response) => {
          if (response.data != null) {
            toast.success(
              t('messages.updated', { id: response.data.id, branch: response.data.branch, date: response.data.date_text, start: response.data.start_time, end: response.data.end_time }),
              {
                duration: 4000,
                position: 'top-center',
              },
            );
            //citas que se cancelaron por caer en el bloqueo
            if (response.data.cancelled_appointments > 0) {
              toast(t('messages.cancelledAppointments', { count: response.data.cancelled_appointments }), { icon: '⚠️', duration: 6000 });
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
              : t('messages.updateError'),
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
              {t('form.updateTitle')}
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
          <Grid size={{ xs: 12, sm: 6 }}>
            <FormControl variant="outlined" fullWidth sx={{ m: 1 }}>
              <Controller
                name="block_date"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    id="block_date"
                    label={t('common:range.date')}
                    type="date"
                    slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: today } }}
                    error={Boolean(errors.block_date)}
                    helperText={errors.block_date ? errors.block_date.message : ' '}
                  />
                )}
              />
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
