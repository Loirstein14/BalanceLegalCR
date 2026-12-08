import { useState, useEffect, useContext, useMemo } from 'react';
import { Calendar, dateFnsLocalizer } from 'react-big-calendar';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import './agenda.css';
import { format, parse, startOfWeek, getDay } from 'date-fns';
import { es, enUS } from 'date-fns/locale';
import Paper from '@mui/material/Paper';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { alpha, darken, lighten } from '@mui/material/styles';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { StatusChip } from '../Common/StatusChip';
import { useIsDark } from '../Common/useIsDark';
import AppointmentService from '../../services/AppointmentService';
import BranchService from '../../services/BranchService';
import { UserContext } from '../../context/UserContext';

//la semana empieza el lunes
const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek: (date) => startOfWeek(date, { weekStartsOn: 1 }),
  getDay,
  locales: { es, en: enUS },
});

//une la fecha y la hora en un Date de javascript
const crearFechaHora = (date, time) => new Date(`${date}T${time}`);

//colores de lo que no es cita
const SCHEDULE_COLOR = '#EEF6F1';
const SCHEDULE_COLOR_DARK = 'rgba(63, 154, 107, 0.14)';
const BLOCK_COLOR = '#7D8796';

//agenda semanal con horario bloqueos y citas de la sucursal
export function WeekAgenda() {
  const { t, i18n } = useTranslation('agenda');
  const navigate = useNavigate();
  const isDark = useIsDark();
  const { decodeToken, autorize } = useContext(UserContext);
  const userData = decodeToken();
  const isAdmin = autorize({ requiredRoles: ['Administrador'] });

  //abre en la semana actual
  const [date, setDate] = useState(new Date());
  const [view, setView] = useState('week');
  //el encargado usa su sucursal y el administrador escoge
  const [branchId, setBranchId] = useState(isAdmin ? '' : userData.branch_id);
  const [branches, setBranches] = useState([]);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAdmin) return;
    BranchService.getBranches()
      .then((response) => {
        setBranches(response.data);
        setBranchId((value) => value || response.data[0]?.id || '');
      })
      .catch((error) => {
        console.log(error);
        setError(error);
      });
  }, [isAdmin]);

  //lunes de la semana que se está viendo
  const weekStart = format(startOfWeek(date, { weekStartsOn: 1 }), 'yyyy-MM-dd');
  useEffect(() => {
    if (!branchId) return;
    AppointmentService.getAgenda(branchId, weekStart)
      .then((response) => setData(response.data))
      .catch((error) => {
        console.log(error);
        setError(error);
      });
  }, [branchId, weekStart]);

  //citas y bloqueos como eventos
  const events = useMemo(() => {
    if (!data) return [];
    const appointments = data.appointments.map((item) => ({
      id: item.id,
      type: 'appointment',
      title: `${item.client} · ${item.service}`,
      start: new Date(item.starts_at),
      end: new Date(item.ends_at),
      color: item.status_color,
      status: t(`common:appointmentStatus.${item.status_id}`, { defaultValue: item.status }),
    }));
    const blocks = data.blocks.map((item) => ({
      id: 'b' + item.id,
      type: 'block',
      title: t('blocked') + (item.reason ? ': ' + item.reason : ''),
      start: crearFechaHora(item.date, item.start_time),
      end: crearFechaHora(item.date, item.end_time),
      color: BLOCK_COLOR,
    }));
    return [...appointments, ...blocks];
  }, [data, t]);

  //el horario de atención va de fondo
  const backgroundEvents = useMemo(() => {
    if (!data) return [];
    return data.schedules.map((item) => ({
      id: 's' + item.id,
      title: t('open'),
      start: crearFechaHora(item.date, item.start_time),
      end: crearFechaHora(item.date, item.end_time),
      type: 'schedule',
    }));
  }, [data, t]);

  //las horas que se ven van del horario más temprano al más tarde
  const range = useMemo(() => {
    let first = 8;
    let last = 18;
    if (data && data.schedules.length > 0) {
      first = Math.min(...data.schedules.map((item) => Number(item.start_time.substring(0, 2))));
      //si termina con minutos se enseña hasta la hora siguiente
      last = Math.max(
        ...data.schedules.map((item) => {
          const [hour, minute] = item.end_time.split(':').map(Number);
          return minute > 0 ? hour + 1 : hour;
        }),
      );
    }
    const min = new Date();
    min.setHours(first, 0, 0, 0);
    const max = new Date();
    max.setHours(Math.min(last, 23), 0, 0, 0);
    return { min, max };
  }, [data]);

  //cada evento con su color y en oscuro el texto va claro
  const eventPropGetter = (event) => {
    if (event.type === 'schedule') {
      return { style: { backgroundColor: isDark ? SCHEDULE_COLOR_DARK : SCHEDULE_COLOR, border: 'none', color: '#3F9A6B' } };
    }
    //fondo suave con una franja del color del estado a la izquierda
    return {
      style: {
        backgroundColor: alpha(event.color, 0.16),
        border: 'none',
        borderLeft: `4px solid ${event.color}`,
        borderRadius: 6,
        color: isDark ? lighten(event.color, 0.6) : darken(event.color, 0.5),
        fontWeight: 500,
      },
    };
  };

  //la cita abre su detalle y el bloqueo enseña el motivo
  const onSelectEvent = (event) => {
    if (event.type === 'appointment') {
      navigate(`/appointment/${event.id}`);
    } else if (event.type === 'block') {
      toast(event.title, { icon: '🔒' });
    }
  };

  //textos de la barra del calendario
  const messages = {
    today: t('today'),
    previous: t('previous'),
    next: t('next'),
    week: t('week'),
    day: t('day'),
    date: t('date'),
    time: t('time'),
    event: t('event'),
    noEventsInRange: t('empty'),
    showMore: (count) => t('more', { count }),
  };

  //estados que aparecen en la semana para la leyenda
  const legend = data
    ? data.appointments.filter((item, index) => data.appointments.findIndex((row) => row.status_id === item.status_id) === index)
    : [];
  const branchName = isAdmin ? branches.find((branch) => branch.id === branchId)?.name : userData.branch;

  if (error) return <p>{t('common:error', { message: error.message })}</p>;
  if (!isAdmin && !userData.branch_id) return <p>{t('noBranch')}</p>;

  return (
    <Paper sx={{ p: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap', mb: 2 }}>
        <Typography variant="h6" sx={{ flexGrow: 1 }}>
          {t('title', { branch: branchName || '' })}
        </Typography>
        {isAdmin && (
          <FormControl size="small" sx={{ minWidth: 220 }}>
            <InputLabel id="agenda-branch">{t('common:range.branch')}</InputLabel>
            <Select labelId="agenda-branch" label={t('common:range.branch')} value={branchId} onChange={(e) => setBranchId(e.target.value)}>
              {branches.map((branch) => (
                <MenuItem key={branch.id} value={branch.id}>
                  {branch.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        )}
      </Box>
      {/* leyenda con los mismos colores de toda la app */}
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
        <StatusChip label={t('open')} color="#3F9A6B" />
        <StatusChip label={t('blocked')} color={BLOCK_COLOR} />
        {legend.map((item) => (
          <StatusChip
            key={item.status_id}
            label={t(`common:appointmentStatus.${item.status_id}`, { defaultValue: item.status })}
            color={item.status_color}
          />
        ))}
      </Box>
      {data && data.schedules.length === 0 && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          {t('noSchedule')}
        </Typography>
      )}
      <Box sx={{ height: 700 }}>
        <Calendar
          localizer={localizer}
          culture={i18n.resolvedLanguage === 'en' ? 'en' : 'es'}
          events={events}
          backgroundEvents={backgroundEvents}
          startAccessor="start"
          endAccessor="end"
          tooltipAccessor={(event) => (event.status ? `${event.title} · ${event.status}` : event.title)}
          date={date}
          view={view}
          onNavigate={setDate}
          onView={setView}
          onSelectEvent={onSelectEvent}
          eventPropGetter={eventPropGetter}
          messages={messages}
          views={['week', 'day']}
          min={range.min}
          max={range.max}
          step={30}
          timeslots={2}
          popup
        />
      </Box>
    </Paper>
  );
}
