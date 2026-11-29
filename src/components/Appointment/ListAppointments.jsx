import React from 'react';
import { useState, useEffect } from 'react';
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

//historial de reservas con filtros
export function ListAppointments() {
  const { t } = useTranslation('appointment');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);
  //filtros vacíos al inicio
  const [clientId, setClientId] = useState('');
  const [date, setDate] = useState('');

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
        setError(error);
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

  //se filtra la lista sin volver a llamar al API
  const filtered = data
    ? data.filter(
        (row) =>
          (clientId === '' || row.client_id === clientId) &&
          (date === '' || row.starts_at.substring(0, 10) === date),
      )
    : [];

  const cleanFilters = () => {
    setClientId('');
    setDate('');
  };

  return (
    <>
      {data && data.length > 0 && (
        <Box sx={{ width: '100%' }}>
          <Paper sx={{ width: '100%', mb: 2 }}>
            <Toolbar sx={{ pl: { sm: 2 }, pr: { xs: 1, sm: 2 }, gap: 2, py: 1, flexWrap: 'wrap' }}>
              <Typography sx={{ flex: '1 1 auto' }} variant="h6" component="div">
                {t('list.title', { branch: data[0].branch })}
              </Typography>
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
              <Button component={Link} to="/appointment/create" variant="contained" startIcon={<AddIcon />}>
                {t('list.new')}
              </Button>
            </Toolbar>
            <TableContainer>
              <Table sx={{ minWidth: 650 }}>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 'bold' }}>{t('fields.dateTime')}</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>{t('fields.client')}</TableCell>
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
                      <TableCell colSpan={5} align="center">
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
                      <TableCell>{row.client}</TableCell>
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
