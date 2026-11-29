import * as React from 'react';
import { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import Box from '@mui/material/Box';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TablePagination from '@mui/material/TablePagination';
import TableRow from '@mui/material/TableRow';
import TableSortLabel from '@mui/material/TableSortLabel';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import Paper from '@mui/material/Paper';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import Chip from '@mui/material/Chip';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import VisibilityIcon from '@mui/icons-material/Visibility';
import PointOfSaleIcon from '@mui/icons-material/PointOfSale';
import FilterAltOffIcon from '@mui/icons-material/FilterAltOff';
import AddIcon from '@mui/icons-material/Add';
import { visuallyHidden } from '@mui/utils';
import { Link } from 'react-router-dom';
import InvoiceService from '../../services/InvoiceService';
import { useTranslation } from 'react-i18next';
import { money } from '../../i18n/format';

//el total se compara como número
function descendingComparator(a, b, orderBy) {
  const valueA = orderBy === 'total' ? Number(a[orderBy]) : a[orderBy];
  const valueB = orderBy === 'total' ? Number(b[orderBy]) : b[orderBy];
  if (valueB < valueA) {
    return -1;
  }
  if (valueB > valueA) {
    return 1;
  }
  return 0;
}

function getComparator(order, orderBy) {
  return order === 'desc'
    ? (a, b) => descendingComparator(a, b, orderBy)
    : (a, b) => -descendingComparator(a, b, orderBy);
}

function stableSort(array, comparator) {
  const stabilizedThis = array.map((el, index) => [el, index]);
  stabilizedThis.sort((a, b) => {
    const order = comparator(a[0], b[0]);
    if (order !== 0) {
      return order;
    }
    return a[1] - b[1];
  });
  return stabilizedThis.map((el) => el[0]);
}

//color según el estado de la factura
const statusColor = (statusId) => {
  if (statusId === 1) return 'warning';
  if (statusId === 2) return 'success';
  if (statusId === 3) return 'error';
  return 'default';
};

//máximo 4 columnas
const headCells = [
  { id: 'number', numeric: false, label: 'fields.invoice' },
  { id: 'invoice_datetime', numeric: false, label: 'fields.date' },
  { id: 'client', numeric: false, label: 'fields.client' },
  { id: 'total', numeric: true, label: 'fields.total' },
];

//encabezado de la tabla con ordenamiento
function TableInvoicesHead(props) {
  const { order, orderBy, onRequestSort } = props;
  const { t } = useTranslation('invoice');
  const createSortHandler = (property) => (event) => {
    onRequestSort(event, property);
  };

  return (
    <TableHead>
      <TableRow>
        {headCells.map((headCell) => (
          <TableCell
            key={headCell.id}
            align={headCell.numeric ? 'right' : 'left'}
            sortDirection={orderBy === headCell.id ? order : false}
            sx={{ fontWeight: 'bold' }}
          >
            <TableSortLabel
              active={orderBy === headCell.id}
              direction={orderBy === headCell.id ? order : 'asc'}
              onClick={createSortHandler(headCell.id)}
            >
              {t(headCell.label)}
              {orderBy === headCell.id ? (
                <Box component="span" sx={visuallyHidden}>
                  {order === 'desc' ? t('common:table.sortDesc') : t('common:table.sortAsc')}
                </Box>
              ) : null}
            </TableSortLabel>
          </TableCell>
        ))}
        <TableCell align="center" sx={{ fontWeight: 'bold' }}>
          {t('common:table.actions')}
        </TableCell>
      </TableRow>
    </TableHead>
  );
}

TableInvoicesHead.propTypes = {
  onRequestSort: PropTypes.func.isRequired,
  order: PropTypes.oneOf(['asc', 'desc']).isRequired,
  orderBy: PropTypes.string.isRequired,
};

//historial de facturas con filtros
export default function TableInvoices() {
  const { t } = useTranslation('invoice');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    InvoiceService.getInvoices()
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

  const [order, setOrder] = useState('desc'); //la más nueva primero
  const [orderBy, setOrderBy] = useState('invoice_datetime');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  //filtros vacíos al inicio
  const [clientId, setClientId] = useState('');
  const [date, setDate] = useState('');

  const handleRequestSort = (event, property) => {
    const isAsc = orderBy === property && order === 'asc';
    setOrder(isAsc ? 'desc' : 'asc');
    setOrderBy(property);
  };

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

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
          (date === '' || row.invoice_datetime.substring(0, 10) === date),
      )
    : [];

  //al cambiar un filtro se devuelve a la primera página
  const changeClient = (value) => {
    setClientId(value);
    setPage(0);
  };
  const changeDate = (value) => {
    setDate(value);
    setPage(0);
  };
  const cleanFilters = () => {
    setClientId('');
    setDate('');
    setPage(0);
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
                  onChange={(e) => changeClient(e.target.value)}
                >
                  <MenuItem value="">{t('appointment:list.allClients')}</MenuItem>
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
                onChange={(e) => changeDate(e.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
              />
              <Button variant="outlined" startIcon={<FilterAltOffIcon />} onClick={cleanFilters}>
                {t('common:actions.clear')}
              </Button>
              <Button component={Link} to="/invoice/create" variant="contained" startIcon={<AddIcon />}>
                {t('list.new')}
              </Button>
            </Toolbar>
            <TableContainer>
              <Table sx={{ minWidth: 650 }}>
                <TableInvoicesHead
                  order={order}
                  orderBy={orderBy}
                  onRequestSort={handleRequestSort}
                />
                <TableBody>
                  {filtered.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} align="center">
                        {t('list.empty')}
                      </TableCell>
                    </TableRow>
                  )}
                  {stableSort(filtered, getComparator(order, orderBy))
                    .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                    .map((row) => (
                      <TableRow hover key={row.id}>
                        <TableCell>
                          {row.number}
                          <br />
                          <Chip
                            label={t(`common:invoiceStatus.${row.status_id}`, { defaultValue: row.status })}
                            size="small"
                            color={statusColor(row.status_id)}
                            sx={{ mt: 0.5, fontWeight: 'bold' }}
                          />
                        </TableCell>
                        <TableCell>{row.invoice_date}</TableCell>
                        <TableCell>{row.client}</TableCell>
                        <TableCell align="right">
                          {money(row.total)}
                        </TableCell>
                        <TableCell align="center">
                          <Tooltip title={t('list.view')}>
                            <IconButton
                              component={Link}
                              to={`/invoice/${row.id}`}
                              color="primary"
                            >
                              <VisibilityIcon />
                            </IconButton>
                          </Tooltip>
                          {/* solo las proformas se pueden editar o facturar */}
                          {row.status_id === 1 && (
                            <Tooltip title={t('list.editProforma')}>
                              <IconButton component={Link} to={`/invoice/issue/${row.id}`} color="success">
                                <PointOfSaleIcon />
                              </IconButton>
                            </Tooltip>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            </TableContainer>
            <TablePagination
              rowsPerPageOptions={[5, 10, 25]}
              component="div"
              count={filtered.length}
              rowsPerPage={rowsPerPage}
              page={page}
              onPageChange={handleChangePage}
              onRowsPerPageChange={handleChangeRowsPerPage}
              labelRowsPerPage={t('common:table.rowsPerPage')}
              labelDisplayedRows={({ from, to, count }) => t('common:table.displayedRows', { from, to, count })}
            />
          </Paper>
        </Box>
      )}
    </>
  );
}
