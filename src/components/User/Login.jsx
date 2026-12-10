import { useContext } from 'react';
import Box from '@mui/material/Box';
import FormControl from '@mui/material/FormControl';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import LoginIcon from '@mui/icons-material/Login';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import UserService from '../../services/UserService';
import { UserContext } from '../../context/UserContext';
import { AuthLayout } from './AuthLayout';

//iniciar sesión con correo y contraseña
export function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation('user');
  const { saveUser } = useContext(UserContext);

  const loginSchema = yup.object({
    email: yup.string().required(t('validation.emailRequired')).email(t('validation.emailFormat')),
    password: yup.string().required(t('validation.passwordRequired')),
  });
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: { email: '', password: '' },
    resolver: yupResolver(loginSchema),
  });

  const onSubmit = (DataForm) => {
    UserService.loginUser(DataForm)
      .then((response) => {
        //el API devuelve el token
        saveUser(response.data);
        toast.success(t('messages.welcome'), { duration: 4000 });
        //si venía de una página protegida se regresa a ella
        navigate(location.state?.from?.pathname || '/');
      })
      .catch((error) => {
        console.log(error);
        toast.error(typeof error.response?.data === 'string' ? error.response.data : t('messages.loginError'), {
          duration: 4000,
        });
      });
  };
  const onError = (errors, e) => console.log(errors, e);

  return (
    <AuthLayout>
      <Box sx={{ maxWidth: 380, mx: 'auto' }}>
        <form onSubmit={handleSubmit(onSubmit, onError)} noValidate>
          <Typography variant="h5">{t('login.title')}</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            {t('auth.loginSubtitle')}
          </Typography>
          <FormControl variant="outlined" fullWidth sx={{ mb: 1 }}>
            <Controller
              name="email"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  id="email"
                  label={t('fields.email')}
                  autoComplete="email"
                  error={Boolean(errors.email)}
                  helperText={errors.email ? errors.email.message : ' '}
                />
              )}
            />
          </FormControl>
          <FormControl variant="outlined" fullWidth sx={{ mb: 1 }}>
            <Controller
              name="password"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  id="password"
                  label={t('fields.password')}
                  type="password"
                  autoComplete="current-password"
                  error={Boolean(errors.password)}
                  helperText={errors.password ? errors.password.message : ' '}
                />
              )}
            />
          </FormControl>
          <Button type="submit" variant="contained" color="primary" size="large" fullWidth startIcon={<LoginIcon />}>
            {t('login.submit')}
          </Button>
          <Typography variant="body2" sx={{ mt: 2, textAlign: 'center' }}>
            {t('login.noAccount')} <Link to="/user/create">{t('login.signupLink')}</Link>
          </Typography>
        </form>
      </Box>
    </AuthLayout>
  );
}
