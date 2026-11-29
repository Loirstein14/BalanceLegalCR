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
import FormControlLabel from '@mui/material/FormControlLabel';
import Switch from '@mui/material/Switch';
import VisibilityIcon from '@mui/icons-material/Visibility';
import EditIcon from '@mui/icons-material/Edit';
import AddIcon from '@mui/icons-material/Add';
import Button from '@mui/material/Button';
import { visuallyHidden } from '@mui/utils';
import { Link } from 'react-router-dom';
import ProductService from '../../services/ProductService';
import { useTranslation } from 'react-i18next';
import { money } from '../../i18n/format';

//los campos numéricos se comparan como número
function descendingComparator(a, b, orderBy) {
  const valueA = orderBy === 'price' ? Number(a[orderBy]) : a[orderBy];
  const valueB = orderBy === 'price' ? Number(b[orderBy]) : b[orderBy];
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

//encabezados de la tabla con la llave del texto
const headCells = [
  { id: 'name', numeric: false, label: 'fields.product' },
  { id: 'category', numeric: false, label: 'fields.category' },
  { id: 'price', numeric: true, label: 'fields.price' },
];

//encabezado de la tabla con ordenamiento
function TableProductsHead(props) {
  const { order, orderBy, onRequestSort } = props;
  const { t } = useTranslation('product');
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

TableProductsHead.propTypes = {
  onRequestSort: PropTypes.func.isRequired,
  order: PropTypes.oneOf(['asc', 'desc']).isRequired,
  orderBy: PropTypes.string.isRequired,
};

//tabla de mantenimiento de productos
export default function TableProducts() {
  const { t } = useTranslation('product');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    ProductService.getProducts()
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

  const [order, setOrder] = useState('asc');
  const [orderBy, setOrderBy] = useState('name');
  const [page, setPage] = useState(0);
  const [dense, setDense] = useState(false);
  const [rowsPerPage, setRowsPerPage] = useState(5);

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

  const handleChangeDense = (event) => {
    setDense(event.target.checked);
  };

  if (!loaded) return <p>{t('common:loading')}</p>;
  if (error) return <p>{t('common:error', { message: error.message })}</p>;

  return (
    <>
      {data && data.length > 0 && (
        <Box sx={{ width: '100%' }}>
          <Paper sx={{ width: '100%', mb: 2 }}>
            <Toolbar sx={{ pl: { sm: 2 }, pr: { xs: 1, sm: 1 } }}>
              <Typography sx={{ flex: '1 1 100%' }} variant="h6" component="div">
                {t('table.title')}
              </Typography>
              <Button component={Link} to="/product/create" variant="contained" startIcon={<AddIcon />} sx={{ flexShrink: 0 }}>
                {t('table.new')}
              </Button>
            </Toolbar>
            <TableContainer>
              <Table sx={{ minWidth: 650 }} size={dense ? 'small' : 'medium'}>
                <TableProductsHead
                  order={order}
                  orderBy={orderBy}
                  onRequestSort={handleRequestSort}
                />
                <TableBody>
                  {stableSort(data, getComparator(order, orderBy))
                    .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                    .map((row) => (
                      <TableRow hover key={row.id}>
                        <TableCell>{row.name}</TableCell>
                        <TableCell>{t(`categories.${row.category_id}`, { defaultValue: row.category })}</TableCell>
                        <TableCell align="right">
                          {money(row.price)}
                        </TableCell>
                        <TableCell align="center">
                          <Tooltip title={t('common:actions.viewDetail')}>
                            <IconButton
                              component={Link}
                              to={`/product/${row.id}`}
                              color="primary"
                            >
                              <VisibilityIcon />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title={t('common:actions.edit')}>
                            <IconButton component={Link} to={`/product/update/${row.id}`} color="primary">
                              <EditIcon />
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            </TableContainer>
            <TablePagination
              rowsPerPageOptions={[5, 10, 25]}
              component="div"
              count={data.length}
              rowsPerPage={rowsPerPage}
              page={page}
              onPageChange={handleChangePage}
              onRowsPerPageChange={handleChangeRowsPerPage}
              labelRowsPerPage={t('common:table.rowsPerPage')}
              labelDisplayedRows={({ from, to, count }) => t('common:table.displayedRows', { from, to, count })}
            />
          </Paper>
          <FormControlLabel
            control={<Switch checked={dense} onChange={handleChangeDense} />}
            label={t('common:table.dense')}
          />
        </Box>
      )}
    </>
  );
}
