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
import BranchService from '../../services/BranchService';
import { useTranslation } from 'react-i18next';
import { SelectManagers } from './Form/SelectManagers';

export function CreateBranch() {
  const navigate = useNavigate();
  const { t } = useTranslation('branch');
  //validaciones
  const branchSchema = yup.object({
    name: yup
      .string()
      .required(t('validation.nameRequired'))
      .min(3, t('validation.nameMin'))
      .max(100, t('validation.nameMax')),
    description: yup
      .string()
      .required(t('validation.descriptionRequired'))
      .min(10, t('validation.descriptionMin')),
    address: yup
      .string()
      .required(t('validation.addressRequired'))
      .min(10, t('validation.addressMin')),
    phone: yup
      .string()
      .required(t('validation.phoneRequired'))
      .matches(/^\d{4}-\d{4}$/, t('validation.phoneFormat')),
    email: yup.string().required(t('validation.emailRequired')).email(t('validation.emailInvalid')),
    //arreglo con los ids de los encargados
    managers: yup.array(),
  });
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      name: '',
      description: '',
      address: '',
      phone: '',
      email: '',
      managers: [],
    },
    resolver: yupResolver(branchSchema),
  });

  const onError = (errors, e) => console.log(errors, e);

  const onSubmit = (DataForm) => {
    console.log('Formulario:');
    console.log(DataForm);
    try {
      BranchService.createBranch(DataForm)
        .then((response) => {
          if (response.data != null) {
            toast.success(t('messages.created', { id: response.data.id, name: response.data.name }), {
              duration: 4000,
              position: 'top-center',
            });
            return navigate('/branch-table');
          }
        })
        .catch((error) => {
          console.log(error);
          //el API manda el mensaje del error
          toast.error(
            typeof error.response?.data === 'string' && error.response.data
              ? error.response.data
              : t('messages.createError'),
          );
        });
    } catch (error) {
      console.error(error);
    }
  };

  //encargados libres
  const [dataManagers, setDataManagers] = useState([]);
  const [loadedManagers, setLoadedManagers] = useState(false);
  useEffect(() => {
    BranchService.getAvailableManagers()
      .then((response) => {
        console.log(response);
        setDataManagers(response.data);
        setLoadedManagers(true);
      })
      .catch((error) => {
        //si no hay encargados libres la lista queda vacía
        console.log(error);
        setDataManagers([]);
        setLoadedManagers(true);
      });
  }, []);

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
              <Controller
                name="name"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    id="name"
                    label={t('fields.name')}
                    error={Boolean(errors.name)}
                    helperText={errors.name ? errors.name.message : ' '}
                  />
                )}
              />
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, sm: 3 }}>
            <FormControl variant="outlined" fullWidth sx={{ m: 1 }}>
              <Controller
                name="phone"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    id="phone"
                    label={t('fields.phone')}
                    placeholder="2222-3333"
                    error={Boolean(errors.phone)}
                    helperText={errors.phone ? errors.phone.message : ' '}
                  />
                )}
              />
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, sm: 3 }}>
            <FormControl variant="outlined" fullWidth sx={{ m: 1 }}>
              <Controller
                name="email"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    id="email"
                    label={t('fields.email')}
                    error={Boolean(errors.email)}
                    helperText={errors.email ? errors.email.message : ' '}
                  />
                )}
              />
            </FormControl>
          </Grid>
          <Grid size={12}>
            <FormControl variant="outlined" fullWidth sx={{ m: 1 }}>
              <Controller
                name="description"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    id="description"
                    label={t('fields.description')}
                    multiline
                    rows={3}
                    error={Boolean(errors.description)}
                    helperText={errors.description ? errors.description.message : ' '}
                  />
                )}
              />
            </FormControl>
          </Grid>
          <Grid size={12}>
            <FormControl variant="outlined" fullWidth sx={{ m: 1 }}>
              <Controller
                name="address"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    id="address"
                    label={t('fields.address')}
                    error={Boolean(errors.address)}
                    helperText={errors.address ? errors.address.message : ' '}
                  />
                )}
              />
            </FormControl>
          </Grid>
          <Grid size={12}>
            <FormControl variant="outlined" fullWidth sx={{ m: 1 }}>
              {loadedManagers && (
                <Controller
                  name="managers"
                  control={control}
                  render={({ field }) => <SelectManagers field={field} data={dataManagers} />}
                />
              )}
              <FormHelperText>
                {dataManagers.length === 0 ? t('form.noManagers') : t('form.managersHelp')}
              </FormHelperText>
            </FormControl>
          </Grid>
          <Grid size={12}>
            <Button type="submit" variant="contained" color="secondary" sx={{ m: 1 }}>
              {t('common:actions.save')}
            </Button>
            <Button variant="outlined" sx={{ m: 1 }} onClick={() => navigate('/branch-table')}>
              {t('common:actions.cancel')}
            </Button>
          </Grid>
        </Grid>
      </form>
    </Paper>
  );
}
