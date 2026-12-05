import React from 'react';
import { useState, useEffect, useContext } from 'react';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import VisibilityIcon from '@mui/icons-material/Visibility';
import FilterAltOffIcon from '@mui/icons-material/FilterAltOff';
import AddIcon from '@mui/icons-material/Add';
import { Link } from 'react-router-dom';
import AppointmentService from '../../services/AppointmentService';
import { useTranslation } from 'react-i18next';
import { UserContext } from '../../context/UserContext';

//historial de reservas con filtros
export function ListAppointments() {
  const { t } = useTranslation('appointment');
  const { decodeToken, autorize } = useContext(UserContext);
  const userData = decodeToken();
  const isAdmin = autorize({ requiredRoles: ['Administrador'] });
  const isManager = autorize({ requiredRoles: ['Encargado'] });
  const isClient = autorize({ requiredRoles: ['Cliente'] });
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);
  //filtros vacíos al inicio
  const [clientId, setClientId] = useState('');
  const [date, setDate] = useState('');
  const [branchId, setBranchId] = useState('');
  const [statusId, setStatusId] = useState('');
  const [service, setService] = useState('');

  useEffect(() => {
    AppointmentService.getAppointments()
      .then((response) => {
        console.log(response);
        setData(response.data);
        setError(response.error);
        setLoaded(true);
      })
      .catch((error) => {
        console.log(error);
        //si no hay reservas el API responde 400 y se enseña la lista vacía
        if (error.response?.status === 400) {
          setData([]);
        } else {
          setError(error);
        }
        setLoaded(true);
      });
  }, []);

  if (!loaded) return <p>{t('common:loading')}</p>;
  if (error) return <p>{t('common:error', { message: error.message })}</p>;

  //clientes sin repetir para el filtro
  const clients = data
    ? data
        .filter((row, index) => data.findIndex((item) => item.client_id === row.client_id) === index)
        .sort((a, b) => a.client.localeCompare(b.client))
    : [];

  //sucursales sin repetir para el filtro del administrador
  const branches = data
    ? data
        .filter((row, index) => data.findIndex((item) => item.branch_id === row.branch_id) === index)
        .sort((a, b) => a.branch.localeCompare(b.branch))
    : [];

  //estados sin repetir para el filtro
  const statuses = data
    ? data
        .filter((row, index) => data.findIndex((item) => item.status_id === row.status_id) === index)
        .sort((a, b) => a.status_id - b.status_id)
    : [];

  //servicios sin repetir para el filtro
  const services = data ? [...new Set(data.map((row) => row.service))].sort((a, b) => a.localeCompare(b)) : [];

  //se filtra la lista sin volver a llamar al API
  const filtered = data
    ? data.filter(
        (row) =>
          (clientId === '' || row.client_id === clientId) &&
          (branchId === '' || row.branch_id === branchId) &&
          (statusId === '' || row.status_id === statusId) &&
          (service === '' || row.service === service) &&
          (date === '' || row.starts_at.substring(0, 10) === date),
      )
    : [];

  const cleanFilters = () => {
    setClientId('');
    setDate('');
    setBranchId('');
    setStatusId('');
    setService('');
  };

  return (
    <>
      {data && (
        <Box sx={{ width: '100%' }}>
          <Paper sx={{ width: '100%', mb: 2 }}>
            <Toolbar sx={{ pl: { sm: 2 }, pr: { xs: 1, sm: 2 }, gap: 2, py: 1, flexWrap: 'wrap' }}>
              <Typography sx={{ flex: '1 1 auto' }} variant="h6" component="div">
                {isAdmin ? t('list.titleAll') : isClient ? t('list.titleMine') : t('list.title', { branch: userData.branch })}
              </Typography>
              {isAdmin && (
                <FormControl size="small" sx={{ minWidth: 200 }}>
                  <InputLabel id="filter-branch">{t('fields.branch')}</InputLabel>
                  <Select
                    labelId="filter-branch"
                    label={t('fields.branch')}
                    value={branchId}
                    onChange={(e) => setBranchId(e.target.value)}
                  >
                    <MenuItem value="">{t('common:range.all')}</MenuItem>
                    {branches.map((row) => (
                      <MenuItem key={row.branch_id} value={row.branch_id}>
                        {row.branch}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              )}
              {!isClient && (
                <FormControl size="small" sx={{ minWidth: 220 }}>
                  <InputLabel id="filter-client">{t('fields.client')}</InputLabel>
                  <Select
                    labelId="filter-client"
                    label={t('fields.client')}
                    value={clientId}
                    onChange={(e) => setClientId(e.target.value)}
                  >
                    <MenuItem value="">{t('list.allClients')}</MenuItem>
                    {clients.map((row) => (
                      <MenuItem key={row.client_id} value={row.client_id}>
                        {row.client}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              )}
              <FormControl size="small" sx={{ minWidth: 160 }}>
                <InputLabel id="filter-status">{t('fields.status')}</InputLabel>
                <Select
                  labelId="filter-status"
                  label={t('fields.status')}
                  value={statusId}
                  onChange={(e) => setStatusId(e.target.value)}
                >
                  <MenuItem value="">{t('list.allStatuses')}</MenuItem>
                  {statuses.map((row) => (
                    <MenuItem key={row.status_id} value={row.status_id}>
                      {t(`common:appointmentStatus.${row.status_id}`, { defaultValue: row.status })}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FormControl size="small" sx={{ minWidth: 220 }}>
                <InputLabel id="filter-service">{t('fields.service')}</InputLabel>
                <Select
                  labelId="filter-service"
                  label={t('fields.service')}
                  value={service}
                  onChange={(e) => setService(e.target.value)}
                >
                  <MenuItem value="">{t('list.allServices')}</MenuItem>
                  {services.map((name) => (
                    <MenuItem key={name} value={name}>
                      {name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <TextField
                size="small"
                type="date"
                label={t('fields.date')}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
              />
              <Button variant="outlined" startIcon={<FilterAltOffIcon />} onClick={cleanFilters}>
                {t('common:actions.clear')}
              </Button>
              {(isManager || isClient) && (
                <Button component={Link} to="/appointment/create" variant="contained" startIcon={<AddIcon />}>
                  {t('list.new')}
                </Button>
              )}
            </Toolbar>
            <TableContainer>
              <Table sx={{ minWidth: 650 }}>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 'bold' }}>{t('fields.dateTime')}</TableCell>
                    {!isManager && <TableCell sx={{ fontWeight: 'bold' }}>{t('fields.branch')}</TableCell>}
                    {!isClient && <TableCell sx={{ fontWeight: 'bold' }}>{t('fields.client')}</TableCell>}
                    <TableCell sx={{ fontWeight: 'bold' }}>{t('fields.service')}</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>{t('fields.status')}</TableCell>
                    <TableCell align="center" sx={{ fontWeight: 'bold' }}>
                      {t('common:actions.detail')}
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filtered.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} align="center">
                        {t('list.empty')}
                      </TableCell>
                    </TableRow>
                  )}
                  {filtered.map((row) => (
                    <TableRow hover key={row.id}>
                      <TableCell>
                        {row.appointment_date}
                        <Typography variant="body2" color="text.secondary">
                          {row.time_range}
                        </Typography>
                      </TableCell>
                      {!isManager && <TableCell>{row.branch}</TableCell>}
                      {!isClient && <TableCell>{row.client}</TableCell>}
                      <TableCell>{row.service}</TableCell>
                      <TableCell>
                        {/* el color del estado viene de la BD */}
                        <Chip
                          label={t(`common:appointmentStatus.${row.status_id}`, { defaultValue: row.status })}
                          size="small"
                          sx={{ backgroundColor: row.status_color, color: 'common.white', fontWeight: 'bold' }}
                        />
                      </TableCell>
                      <TableCell align="center">
                        <Tooltip title={t('common:actions.viewDetail')}>
                          <IconButton
                            component={Link}
                            to={`/appointment/${row.id}`}
                            color="primary"
                          >
                            <VisibilityIcon />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Box>
      )}
    </>
  );
}
