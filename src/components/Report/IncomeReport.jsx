import { useState, useEffect, useContext } from 'react';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Grid from '@mui/material/Grid';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Button from '@mui/material/Button';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableFooter from '@mui/material/TableFooter';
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
import BranchService from '../../services/BranchService';
import { UserContext } from '../../context/UserContext';
import { money, number } from '../../i18n/format';
import { ReportHeader } from './ReportHeader';
import { StatCard } from '../Dashboard/StatCard';

//reporte de ingresos solo con facturas en estado Facturado
export function IncomeReport() {
  const { t } = useTranslation('report');
  const { autorize } = useContext(UserContext);
  const isAdmin = autorize({ requiredRoles: ['Administrador'] });
  const [report, setReport] = useState(null);

  //el administrador escoge la sucursal y el API la valida
  const [branches, setBranches] = useState([]);
  useEffect(() => {
    if (!isAdmin) return;
    BranchService.getBranches()
      .then((response) => setBranches(response.data))
      .catch((error) => console.log(error));
  }, [isAdmin]);

  const schema = yup.object({
    from: yup.string().required(t('validation.fromRequired')),
    to: yup
      .string()
      .required(t('validation.toRequired'))
      .test('rango', t('validation.toAfter'), function (value) {
        return !value || !this.parent.from || value >= this.parent.from;
      }),
    branch_id: yup.number(),
  });
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      from: format(startOfMonth(new Date()), 'yyyy-MM-dd'),
      to: format(new Date(), 'yyyy-MM-dd'),
      branch_id: 0,
    },
    resolver: yupResolver(schema),
  });

  const onSubmit = (DataForm) => {
    ReportService.getIncome(DataForm.from, DataForm.to, DataForm.branch_id)
      .then((response) => setReport({ ...response.data, branch_id: DataForm.branch_id }))
      .catch((error) => {
        console.log(error);
        toast.error(typeof error.response?.data === 'string' ? error.response.data : t('messages.error'));
      });
  };

  //nombre de la sucursal para el encabezado impreso
  const branchName = (id) => branches.find((item) => item.id === id)?.name;
  const filtersText =
    report && isAdmin ? t('fields.branch') + ': ' + (report.branch_id ? branchName(report.branch_id) : t('allBranches')) : '';

  return (
    <>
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
          {isAdmin && (
            <Grid size={{ xs: 12, sm: 3 }}>
              <Controller
                name="branch_id"
                control={control}
                render={({ field }) => (
                  <TextField {...field} select fullWidth size="small" label={t('fields.branch')} helperText=" ">
                    <MenuItem value={0}>{t('allBranches')}</MenuItem>
                    {branches.map((item) => (
                      <MenuItem key={item.id} value={item.id}>
                        {item.name}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
            </Grid>
          )}
          <Grid size={{ xs: 12, sm: 3 }}>
            <Button type="submit" variant="contained" startIcon={<SearchIcon />} fullWidth>
              {t('generate')}
            </Button>
          </Grid>
        </Grid>
      </form>

      {report && (
        <Paper variant="outlined" sx={{ p: 2 }}>
          <ReportHeader title={t('income.title')} from={report.from} to={report.to} filters={filtersText} />
          <Box className="no-print" sx={{ mb: 2 }}>
            <Button variant="outlined" color="secondary" startIcon={<PrintIcon />} onClick={() => window.print()}>
              {t('print')}
            </Button>
          </Box>

          {/* totales calculados por el API */}
          <Grid container spacing={2} sx={{ mb: 2 }}>
            <Grid size={{ xs: 6, md: 3 }}>
              <StatCard label={t('income.invoices')} value={number(report.totals.invoices)} />
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <StatCard label={t('fields.subtotal')} value={money(report.totals.subtotal)} />
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <StatCard label={t('fields.tax')} value={money(report.totals.tax_total)} />
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <StatCard label={t('income.total')} value={money(report.totals.total)} />
            </Grid>
          </Grid>

          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 'bold' }}>{t('fields.invoice')}</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>{t('fields.date')}</TableCell>
                  {isAdmin && <TableCell sx={{ fontWeight: 'bold' }}>{t('fields.branch')}</TableCell>}
                  <TableCell sx={{ fontWeight: 'bold' }}>{t('fields.client')}</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>{t('fields.issuer')}</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 'bold' }}>{t('fields.subtotal')}</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 'bold' }}>{t('fields.tax')}</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 'bold' }}>{t('fields.total')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {report.rows.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} align="center">
                      {t('empty')}
                    </TableCell>
                  </TableRow>
                )}
                {report.rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>
                      {row.number}
                      {row.appointment_id && <Box sx={{ color: 'text.secondary' }}>{t('income.appointment', { id: row.appointment_id })}</Box>}
                    </TableCell>
                    <TableCell>{row.invoice_date}</TableCell>
                    {isAdmin && <TableCell>{row.branch}</TableCell>}
                    <TableCell>{row.client}</TableCell>
                    <TableCell>{row.issuer}</TableCell>
                    <TableCell align="right">{money(row.subtotal)}</TableCell>
                    <TableCell align="right">{money(row.tax_total)}</TableCell>
                    <TableCell align="right">{money(row.total)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
              {report.rows.length > 0 && (
                <TableFooter>
                  <TableRow>
                    <TableCell colSpan={isAdmin ? 5 : 4} align="right" sx={{ fontWeight: 'bold', color: 'text.primary', fontSize: '0.875rem' }}>
                      {t('income.total')}
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 'bold', color: 'text.primary', fontSize: '0.875rem' }}>{money(report.totals.subtotal)}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 'bold', color: 'text.primary', fontSize: '0.875rem' }}>{money(report.totals.tax_total)}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 'bold', color: 'text.primary', fontSize: '0.875rem' }}>{money(report.totals.total)}</TableCell>
                  </TableRow>
                </TableFooter>
              )}
            </Table>
          </TableContainer>
        </Paper>
      )}
    </>
  );
}
