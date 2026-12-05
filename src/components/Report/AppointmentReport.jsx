import { useState, useContext } from 'react';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TableContainer from '@mui/material/TableContainer';
import PrintIcon from '@mui/icons-material/Print';
import SearchIcon from '@mui/icons-material/Search';
import { useForm, Controller } from 'react-hook-form';
import * as yup from 'yup';
import { yupResolver } from '@hookform/resolvers/yup';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { format, startOfMonth } from 'date-fns';
import ReportService from '../../services/ReportService';
import { UserContext } from '../../context/UserContext';
import { ReportHeader } from './ReportHeader';

//los 7 estados de la reserva
const STATUS_IDS = [1, 2, 3, 4, 5, 6, 7];

//reporte de reservas por rango de fechas y estado
export function AppointmentReport() {
  const { t } = useTranslation('report');
  const { autorize } = useContext(UserContext);
  const isAdmin = autorize({ requiredRoles: ['Administrador'] });
  const [report, setReport] = useState(null);
  //el administrador puede ver una sola sucursal del resultado
  const [branch, setBranch] = useState('');

  const schema = yup.object({
    from: yup.string().required(t('validation.fromRequired')),
    to: yup
      .string()
      .required(t('validation.toRequired'))
      .test('rango', t('validation.toAfter'), function (value) {
        return !value || !this.parent.from || value >= this.parent.from;
      }),
    status_id: yup.number(),
  });
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    //abre con el mes actual
    defaultValues: {
      from: format(startOfMonth(new Date()), 'yyyy-MM-dd'),
      to: format(new Date(), 'yyyy-MM-dd'),
      status_id: 0,
    },
    resolver: yupResolver(schema),
  });

  const onSubmit = (DataForm) => {
    ReportService.getAppointments(DataForm.from, DataForm.to, DataForm.status_id)
      .then((response) => {
        setReport({ ...response.data, status_id: DataForm.status_id });
        setBranch('');
      })
      .catch((error) => {
        console.log(error);
        toast.error(typeof error.response?.data === 'string' ? error.response.data : t('messages.error'));
      });
  };

  const statusName = (id) => t(`common:appointmentStatus.${id}`);
  //sucursales sin repetir del resultado
  const branches = report ? [...new Set(report.rows.map((row) => row.branch))].sort() : [];
  const rows = report ? report.rows.filter((row) => branch === '' || row.branch === branch) : [];
  //cantidad por estado para el resumen
  const counts = STATUS_IDS.map((id) => ({
    id,
    total: rows.filter((row) => row.status_id === id).length,
    color: rows.find((row) => row.status_id === id)?.status_color,
  })).filter((item) => item.total > 0);

  //texto de los filtros para el encabezado impreso
  const filtersText = report
    ? [
        t('fields.status') + ': ' + (report.status_id ? statusName(report.status_id) : t('all')),
        isAdmin ? t('fields.branch') + ': ' + (branch || t('allBranches')) : '',
      ]
        .filter(Boolean)
        .join(' · ')
    : '';

  return (
    <>
      {/* los filtros no salen al imprimir */}
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="no-print">
        <Grid container spacing={2} sx={{ alignItems: 'flex-start', mb: 2 }}>
          <Grid size={{ xs: 12, sm: 3 }}>
            <Controller
              name="from"
              control={control}
              render={({ field }) => (
                <TextField {...field} fullWidth size="small" type="date" label={t('fields.from')} slotProps={{ inputLabel: { shrink: true } }} error={Boolean(errors.from)} helperText={errors.from?.message || ' '} />
              )}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 3 }}>
            <Controller
              name="to"
              control={control}
              render={({ field }) => (
                <TextField {...field} fullWidth size="small" type="date" label={t('fields.to')} slotProps={{ inputLabel: { shrink: true } }} error={Boolean(errors.to)} helperText={errors.to?.message || ' '} />
              )}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 3 }}>
            <Controller
              name="status_id"
              control={control}
              render={({ field }) => (
                <TextField {...field} select fullWidth size="small" label={t('fields.status')} helperText=" ">
                  <MenuItem value={0}>{t('all')}</MenuItem>
                  {STATUS_IDS.map((id) => (
                    <MenuItem key={id} value={id}>
                      {statusName(id)}
                    </MenuItem>
                  ))}
                </TextField>
              )}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 3 }}>
            <Button type="submit" variant="contained" startIcon={<SearchIcon />} fullWidth>
              {t('generate')}
            </Button>
          </Grid>
        </Grid>
      </form>

      {report && (
        <Paper variant="outlined" sx={{ p: 2 }}>
          <ReportHeader title={t('appointments.title')} from={report.from} to={report.to} filters={filtersText} />
          <Box className="no-print" sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mb: 2 }}>
            {isAdmin && (
              <TextField select size="small" label={t('fields.branch')} value={branch} onChange={(e) => setBranch(e.target.value)} sx={{ minWidth: 220 }}>
                <MenuItem value="">{t('allBranches')}</MenuItem>
                {branches.map((name) => (
                  <MenuItem key={name} value={name}>
                    {name}
                  </MenuItem>
                ))}
              </TextField>
            )}
            <Button variant="outlined" color="secondary" startIcon={<PrintIcon />} onClick={() => window.print()}>
              {t('print')}
            </Button>
          </Box>

          {/* resumen por estado */}
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center', mb: 2 }}>
            <Typography variant="body2" sx={{ fontWeight: 'bold', mr: 1 }}>
              {t('appointments.total', { count: rows.length })}
            </Typography>
            {counts.map((item) => (
              <Chip key={item.id} size="small" label={`${statusName(item.id)}: ${item.total}`} sx={{ backgroundColor: item.color, color: 'common.white', fontWeight: 'bold' }} />
            ))}
          </Box>

          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 'bold' }}>#</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>{t('fields.date')}</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>{t('fields.time')}</TableCell>
                  {isAdmin && <TableCell sx={{ fontWeight: 'bold' }}>{t('fields.branch')}</TableCell>}
                  <TableCell sx={{ fontWeight: 'bold' }}>{t('fields.client')}</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>{t('fields.service')}</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>{t('fields.lawyer')}</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>{t('fields.status')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} align="center">
                      {t('empty')}
                    </TableCell>
                  </TableRow>
                )}
                {rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>{row.id}</TableCell>
                    <TableCell>{row.appointment_date}</TableCell>
                    <TableCell>{row.time_range}</TableCell>
                    {isAdmin && <TableCell>{row.branch}</TableCell>}
                    <TableCell>{row.client}</TableCell>
                    <TableCell>{row.service}</TableCell>
                    <TableCell>{row.provider}</TableCell>
                    <TableCell>
                      <Chip size="small" label={statusName(row.status_id)} sx={{ backgroundColor: row.status_color, color: 'common.white', fontWeight: 'bold' }} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}
    </>
  );
}
