import Container from '@mui/material/Container';
import Paper from '@mui/material/Paper';
import Grid from '@mui/material/Grid';
import FormControl from '@mui/material/FormControl';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import UserService from '../../services/UserService';
import { userFields, emptyUser } from './Form/userFields';

//registro propio queda como cliente
export function Signup() {
  const navigate = useNavigate();
  const { t } = useTranslation('user');

  //mismas reglas que valida el API
  const signupSchema = yup.object(userFields(t, true));
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: emptyUser,
    resolver: yupResolver(signupSchema),
  });

  const onSubmit = (DataForm) => {
    //la confirmación no se manda al API
    // eslint-disable-next-line no-unused-vars
    const { confirm, ...user } = DataForm;
    UserService.createUser(user)
      .then((response) => {
        toast.success(t('messages.created', { name: response.data.name }), { duration: 5000 });
        navigate('/user/login');
      })
      .catch((error) => {
        console.log(error);
        toast.error(typeof error.response?.data === 'string' ? error.response.data : t('messages.createError'), {
          duration: 5000,
        });
      });
  };
  const onError = (errors, e) => console.log(errors, e);

  //campo de texto del formulario
  const input = (name, label, props = {}) => (
    <FormControl variant="standard" fullWidth>
      <Controller
        name={name}
        control={control}
        render={({ field }) => (
          <TextField
            {...field}
            id={name}
            label={label}
            error={Boolean(errors[name])}
            helperText={errors[name] ? errors[name].message : ' '}
            {...props}
          />
        )}
      />
    </FormControl>
  );

  return (
    <Container component="main" maxWidth="sm" sx={{ mt: 4 }}>
      <Paper elevation={3} sx={{ p: 4 }}>
        <form onSubmit={handleSubmit(onSubmit, onError)} noValidate>
          <Typography variant="h5" color="secondary" sx={{ fontWeight: 'bold' }}>
            {t('signup.title')}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {t('signup.subtitle')}
          </Typography>
          <Grid container columnSpacing={2}>
            <Grid size={{ xs: 12, sm: 6 }}>{input('first_name', t('fields.firstName'))}</Grid>
            <Grid size={{ xs: 12, sm: 6 }}>{input('last_name', t('fields.lastName'))}</Grid>
            <Grid size={{ xs: 12, sm: 6 }}>{input('id_number', t('fields.idNumber'))}</Grid>
            <Grid size={{ xs: 12, sm: 6 }}>{input('phone', t('fields.phone'))}</Grid>
            <Grid size={{ xs: 12, sm: 6 }}>{input('email', t('fields.email'), { autoComplete: 'email' })}</Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              {input('birth_date', t('fields.birthDate'), { type: 'date', slotProps: { inputLabel: { shrink: true } } })}
            </Grid>
            <Grid size={12}>{input('address', t('fields.address'), { multiline: true, minRows: 2 })}</Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              {input('password', t('fields.password'), { type: 'password', autoComplete: 'new-password' })}
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              {input('confirm', t('fields.confirm'), { type: 'password', autoComplete: 'new-password' })}
            </Grid>
          </Grid>
          <Button type="submit" variant="contained" color="secondary" fullWidth sx={{ mt: 1 }}>
            {t('signup.submit')}
          </Button>
          <Typography variant="body2" sx={{ mt: 2, textAlign: 'center' }}>
            {t('signup.hasAccount')} <Link to="/user/login">{t('signup.loginLink')}</Link>
          </Typography>
        </form>
      </Paper>
    </Container>
  );
}
