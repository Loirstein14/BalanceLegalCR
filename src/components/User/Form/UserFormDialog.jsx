import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Grid from '@mui/material/Grid';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import toast from 'react-hot-toast';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import UserService from '../../../services/UserService';
import { userFields, emptyUser } from './userFields';

UserFormDialog.propTypes = {
  user: PropTypes.object,
  branches: PropTypes.array.isRequired,
  onClose: PropTypes.func.isRequired,
  onSaved: PropTypes.func.isRequired,
};
//crear encargado o editar los datos rol y sucursal de un usuario
export function UserFormDialog({ user, branches, onClose, onSaved }) {
  const { t } = useTranslation('user');
  //sin usuario es un encargado nuevo
  const isNew = !user;
  const isAdmin = !isNew && user.role_id === 3;

  const userSchema = yup.object({
    ...userFields(t, isNew),
    role_id: yup.number().required(),
    branch_id: yup.mixed().notRequired(),
  });
  const {
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: isNew
      ? { ...emptyUser, role_id: 2, branch_id: '' }
      : {
          ...emptyUser,
          first_name: user.first_name,
          last_name: user.last_name,
          id_number: user.id_number || '',
          email: user.email,
          phone: user.phone || '',
          address: user.address || '',
          birth_date: user.birth_date || '',
          role_id: user.role_id,
          branch_id: user.branch_id || '',
        },
    resolver: yupResolver(userSchema),
  });
  const roleId = watch('role_id');

  const onSubmit = (DataForm) => {
    // eslint-disable-next-line no-unused-vars
    const { confirm, ...data } = DataForm;
    //solo el encargado tiene sucursal
    const body = { ...data, branch_id: data.role_id === 2 ? data.branch_id || null : null };
    const request = isNew ? UserService.createManager(body) : UserService.updateUser({ ...body, id: user.id });
    request
      .then((response) => {
        toast.success(
          t(isNew ? 'admin.created' : 'admin.saved', {
            name: response.data.name,
            role: t(`roles.${response.data.role_id}`),
          }),
          { duration: 5000 },
        );
        onSaved();
      })
      .catch((error) => {
        console.log(error);
        toast.error(typeof error.response?.data === 'string' ? error.response.data : t('admin.error'), {
          duration: 5000,
        });
      });
  };

  //campo de texto del formulario
  const input = (name, label, props = {}) => (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <TextField
          {...field}
          fullWidth
          size="small"
          label={label}
          error={Boolean(errors[name])}
          helperText={errors[name] ? errors[name].message : ' '}
          {...props}
        />
      )}
    />
  );

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogTitle>{isNew ? t('admin.newManager') : t('admin.editTitle', { name: user.name })}</DialogTitle>
        <DialogContent>
          <Grid container columnSpacing={2} sx={{ mt: 1 }}>
            <Grid size={{ xs: 12, sm: 6 }}>{input('first_name', t('fields.firstName'))}</Grid>
            <Grid size={{ xs: 12, sm: 6 }}>{input('last_name', t('fields.lastName'))}</Grid>
            <Grid size={{ xs: 12, sm: 6 }}>{input('id_number', t('fields.idNumber'))}</Grid>
            <Grid size={{ xs: 12, sm: 6 }}>{input('phone', t('fields.phone'))}</Grid>
            <Grid size={{ xs: 12, sm: 6 }}>{input('email', t('fields.email'))}</Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              {input('birth_date', t('fields.birthDate'), { type: 'date', slotProps: { inputLabel: { shrink: true } } })}
            </Grid>
            <Grid size={12}>{input('address', t('fields.address'), { multiline: true, minRows: 2 })}</Grid>
            {/* la contraseña solo se pone al crear */}
            {isNew && (
              <>
                <Grid size={{ xs: 12, sm: 6 }}>{input('password', t('fields.password'), { type: 'password', autoComplete: 'new-password' })}</Grid>
                <Grid size={{ xs: 12, sm: 6 }}>{input('confirm', t('fields.confirm'), { type: 'password', autoComplete: 'new-password' })}</Grid>
              </>
            )}
            {/* el rol del administrador no se cambia */}
            {!isNew && !isAdmin && (
              <Grid size={{ xs: 12, sm: 6 }}>
                {input('role_id', t('fields.role'), {
                  select: true,
                  children: [
                    <MenuItem key={1} value={1}>
                      {t('roles.1')}
                    </MenuItem>,
                    <MenuItem key={2} value={2}>
                      {t('roles.2')}
                    </MenuItem>,
                  ],
                })}
              </Grid>
            )}
            {roleId === 2 && (
              <Grid size={{ xs: 12, sm: 6 }}>
                {input('branch_id', t('fields.branch'), {
                  select: true,
                  children: [
                    <MenuItem key="none" value="">
                      {t('admin.noBranch')}
                    </MenuItem>,
                    ...branches.map((branch) => (
                      <MenuItem key={branch.id} value={branch.id}>
                        {branch.name}
                      </MenuItem>
                    )),
                  ],
                })}
              </Grid>
            )}
          </Grid>
          {!isNew && (
            <Typography variant="body2" color="text.secondary">
              {t('admin.relogin')}
            </Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>{t('common:actions.cancel')}</Button>
          <Button type="submit" variant="contained">
            {t('common:actions.save')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
