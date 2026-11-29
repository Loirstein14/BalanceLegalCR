import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import Button from '@mui/material/Button';
import Avatar from '@mui/material/Avatar';
import Chip from '@mui/material/Chip';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TablePagination from '@mui/material/TablePagination';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import SearchIcon from '@mui/icons-material/Search';
import VisibilityIcon from '@mui/icons-material/Visibility';
import GavelIcon from '@mui/icons-material/Gavel';
import ServiceService from '../../services/ServiceService';
import { useTranslation } from 'react-i18next';
import { money } from '../../i18n/format';

//tabla de servicios con buscador
export default function TableServices() {
  const { t } = useTranslation('service');
  //url de las imágenes que están en el API
  const IMG_URL = import.meta.env.VITE_BASE_URL + 'uploads';
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [search, setSearch] = useState(''); //lo que se escribe en el buscador
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);

  useEffect(() => {
    ServiceService.getServices()
      .then((response) => {
        setData(response.data);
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

  //servicios que coinciden con la búsqueda
  const filtered = (data ?? []).filter((s) => s.name.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <Box sx={{ width: '100%' }}>
      <Paper sx={{ width: '100%', mb: 2 }}>
        <Toolbar sx={{ pl: { sm: 2 }, pr: { xs: 1, sm: 2 }, gap: 2, flexWrap: 'wrap', py: 1 }}>
          <Typography sx={{ flex: '1 1 auto' }} variant="h6" component="div">
            {t('table.title')}
          </Typography>
          <TextField
            size="small"
            placeholder={t('catalog.search')}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
              },
            }}
          />
          <Button component={Link} to="/service/create" variant="contained" startIcon={<AddIcon />}>
            {t('table.new')}
          </Button>
        </Toolbar>
        <TableContainer>
          <Table sx={{ minWidth: 650 }}>
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 'bold' }}>{t('fields.service')}</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>{t('fields.duration')}</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>{t('fields.modality')}</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }} align="right">{t('fields.price')}</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }} align="center">{t('common:table.actions')}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filtered.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage).map((row) => (
                <TableRow hover key={row.id}>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                      <Avatar variant="rounded" src={row.image_path ? `${IMG_URL}/${row.image_path}` : undefined} sx={{ bgcolor: 'primary.main' }}>
                        <GavelIcon />
                      </Avatar>
                      {row.name}
                      {!row.is_active && <Chip label={t('inactive')} size="small" />}
                    </Box>
                  </TableCell>
                  <TableCell>{t('common:hours', { count: row.duration_minutes / 60 })}</TableCell>
                  <TableCell>{t(`modalities.${row.modality}`, { defaultValue: row.modality_name })}</TableCell>
                  <TableCell align="right">{money(row.price)}</TableCell>
                  <TableCell align="center">
                    <Tooltip title={t('common:actions.viewDetail')}>
                      <IconButton component={Link} to={`/service/${row.id}`} color="primary">
                        <VisibilityIcon />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title={t('common:actions.edit')}>
                      <IconButton component={Link} to={`/service/update/${row.id}`} color="primary">
                        <EditIcon />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} align="center">
                    {t('table.empty')}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          rowsPerPageOptions={[5, 10, 25]}
          component="div"
          count={filtered.length}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={(e, newPage) => setPage(newPage)}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
          labelRowsPerPage={t('common:table.rowsPerPage')}
          labelDisplayedRows={({ from, to, count }) => t('common:table.displayedRows', { from, to, count })}
        />
      </Paper>
    </Box>
  );
}
