import { useEffect, useState, useContext } from 'react';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import { useTranslation } from 'react-i18next';
import { format, parseISO } from 'date-fns';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, LabelList } from 'recharts';
import DashboardService from '../../services/DashboardService';
import { UserContext } from '../../context/UserContext';
import { money, number } from '../../i18n/format';
import { StatCard } from './StatCard';
import { ChartCard } from './ChartCard';
import { useIsDark } from '../Common/useIsDark';

//colores de los gráficos para cada tema porque recharts no lee el tema de MUI
const chartColors = (isDark) => ({
  //azul de la marca para los gráficos de una sola serie
  BAR: isDark ? '#8EA8E0' : '#1A3D6E',
  //líneas de fondo suaves para que no compitan con las barras
  GRID: isDark ? '#25304A' : '#E0E0E0',
  AXIS: { fontSize: 12, fill: isDark ? '#A3ADC2' : '#555' },
  CURSOR: { fill: isDark ? 'rgba(171,176,244,0.08)' : 'rgba(26,61,110,0.06)' },
  TIP: isDark ? { backgroundColor: '#121A2B', border: '1px solid #25304A', color: '#E6EAF2' } : undefined,
});

//tablero de control del administrador y del encargado
export function Dashboard() {
  const { t } = useTranslation('dashboard');
  const { decodeToken, autorize } = useContext(UserContext);
  const userData = decodeToken();
  const isAdmin = autorize({ requiredRoles: ['Administrador'] });
  const { BAR, GRID, AXIS, CURSOR, TIP } = chartColors(useIsDark());
  //abre con la fecha de hoy de la computadora
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!date) return;
    //para que una respuesta vieja no pise la nueva
    let active = true;
    DashboardService.getDashboard(date)
      .then((response) => {
        if (active) {
          setData(response.data);
          setError('');
        }
      })
      .catch((error) => {
        console.log(error);
        if (active) setError(error);
      });
    return () => {
      active = false;
    };
  }, [date]);

  if (error) return <p>{t('common:error', { message: error.message })}</p>;
  if (!data) return <p>{t('common:loading')}</p>;

  //cada barra lleva el color fijo de su estado
  const statusData = data.by_status.map((row) => ({
    name: t(`common:appointmentStatus.${row.id}`, { defaultValue: row.name }),
    total: Number(row.total),
    fill: row.color_hex,
  }));
  const branchData = data.by_branch.map((row) => ({ name: row.name, total: Number(row.total) }));
  const productData = data.top_products.map((row) => ({ name: row.name, quantity: Number(row.quantity), total: Number(row.total) }));
  const serviceData = data.top_services.map((row) => ({ name: row.name, quantity: Number(row.quantity), total: Number(row.total) }));
  const dayHasAppointments = statusData.some((row) => row.total > 0);
  const dayText = format(parseISO(data.date), t('common:dateFormat'));

  //el número solo sale si la barra no está en cero
  const label = (value) => (value > 0 ? number(value) : '');

  //tooltip de los más vendidos con cantidad y monto
  const soldTooltip = (value, name, item) => [
    t('tooltip.sold', { quantity: number(value), total: money(item.payload.total) }),
    t('tooltip.quantity'),
  ];

  //barras horizontales para los nombres largos
  const topChart = (rows) => (
    <BarChart data={rows} layout="vertical" responsive style={{ width: '100%', height: 220 }} margin={{ left: 8, right: 40 }}>
      <CartesianGrid horizontal={false} stroke={GRID} />
      <XAxis type="number" allowDecimals={false} tick={AXIS} axisLine={false} tickLine={false} />
      <YAxis type="category" dataKey="name" width={170} tick={AXIS} axisLine={false} tickLine={false} />
      <Tooltip formatter={soldTooltip} cursor={CURSOR} contentStyle={TIP} />
      <Bar dataKey="quantity" fill={BAR} radius={[0, 4, 4, 0]} maxBarSize={28}>
        <LabelList dataKey="quantity" position="right" style={AXIS} />
      </Bar>
    </BarChart>
  );

  return (
    <Box sx={{ py: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2, mb: 3 }}>
        <Box>
          <Typography variant="h5" component="h1" color="primary" sx={{ fontWeight: 'bold' }}>
            {t('title')}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {isAdmin ? t('subtitleAll') : t('subtitleBranch', { branch: userData.branch })}
          </Typography>
        </Box>
        <TextField
          size="small"
          type="date"
          label={t('date')}
          value={date}
          onChange={(e) => setDate(e.target.value)}
          slotProps={{ inputLabel: { shrink: true } }}
        />
      </Box>

      {/* números principales */}
      <Grid container spacing={2} sx={{ mb: 2 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard label={t('stats.appointments', { date: dayText })} value={number(data.summary.appointments)} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard label={t('stats.completed')} value={number(data.summary.completed)} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard label={t('stats.income')} value={money(data.summary.month_income)} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard label={t('stats.invoices')} value={number(data.summary.month_invoices)} />
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: isAdmin ? 7 : 12 }}>
          <ChartCard title={t('charts.byStatus', { date: dayText })} empty={!dayHasAppointments ? t('empty.day') : ''}>
            <BarChart data={statusData} responsive style={{ width: '100%', height: 280 }} margin={{ top: 20 }}>
              <CartesianGrid vertical={false} stroke={GRID} />
              <XAxis dataKey="name" tick={AXIS} axisLine={false} tickLine={false} interval={0} />
              <YAxis allowDecimals={false} tick={AXIS} axisLine={false} tickLine={false} width={30} />
              <Tooltip formatter={(value) => [number(value), t('tooltip.appointments')]} cursor={CURSOR} contentStyle={TIP} />
              {/* el color de cada barra viene en el campo fill de los datos */}
              <Bar dataKey="total" radius={[4, 4, 0, 0]} maxBarSize={48}>
                <LabelList dataKey="total" position="top" formatter={label} style={AXIS} />
              </Bar>
            </BarChart>
          </ChartCard>
        </Grid>
        {isAdmin && (
          <Grid size={{ xs: 12, md: 5 }}>
            <ChartCard title={t('charts.byBranch', { date: dayText })} note={t('charts.noCancelled')}>
              <BarChart data={branchData} responsive style={{ width: '100%', height: 280 }} margin={{ top: 20 }}>
                <CartesianGrid vertical={false} stroke={GRID} />
                <XAxis dataKey="name" tick={AXIS} axisLine={false} tickLine={false} interval={0} />
                <YAxis allowDecimals={false} tick={AXIS} axisLine={false} tickLine={false} width={30} />
                <Tooltip formatter={(value) => [number(value), t('tooltip.appointments')]} cursor={CURSOR} contentStyle={TIP} />
                <Bar dataKey="total" fill={BAR} radius={[4, 4, 0, 0]} maxBarSize={48}>
                  <LabelList dataKey="total" position="top" formatter={label} style={AXIS} />
                </Bar>
              </BarChart>
            </ChartCard>
          </Grid>
        )}
        <Grid size={{ xs: 12, md: 6 }}>
          <ChartCard title={t('charts.topProducts')} note={t('charts.soldNote')} empty={productData.length === 0 ? t('empty.sales') : ''}>
            {topChart(productData)}
          </ChartCard>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <ChartCard title={t('charts.topServices')} note={t('charts.soldNote')} empty={serviceData.length === 0 ? t('empty.sales') : ''}>
            {topChart(serviceData)}
          </ChartCard>
        </Grid>
      </Grid>
    </Box>
  );
}
