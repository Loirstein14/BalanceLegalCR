import { useState, useEffect } from 'react';
import Paper from '@mui/material/Paper';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import Button from '@mui/material/Button';
import EditIcon from '@mui/icons-material/Edit';
import SearchIcon from '@mui/icons-material/Search';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import { useTranslation } from 'react-i18next';
import UserService from '../../services/UserService';
import BranchService from '../../services/BranchService';
import { UserFormDialog } from './Form/UserFormDialog';

//color de cada rol en la tabla
const roleColor = { 1: 'default', 2: 'secondary', 3: 'primary' };

//el administrador consulta crea encargados y edita usuarios
export default function TableUsers() {
  const { t } = useTranslation('user');
  const [data, setData] = useState([]);
  const [branches, setBranches] = useState([]);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  //null cerrado, 'new' encargado nuevo o el usuario que se edita
  const [dialog, setDialog] = useState(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    UserService.getUsers()
      .then((response) => setData(response.data))
      .catch((error) => {
        console.log(error);
        setError(error);
      });
  }, [reload]);

  useEffect(() => {
    BranchService.getBranches()
      .then((response) => setBranches(response.data))
      .catch((error) => console.log(error));
  }, []);

  //búsqueda por nombre correo o identificación sin volver al API
  const text = search.trim().toLowerCase();
  const filtered = data.filter(
    (row) =>
      text === '' ||
      row.name.toLowerCase().includes(text) ||
      row.email.toLowerCase().includes(text) ||
      (row.id_number || '').toLowerCase().includes(text),
  );

  const saved = () => {
    setDialog(null);
    setReload((value) => value + 1);
  };

  if (error) return <p>{t('common:error', { message: error.message })}</p>;

  return (
    <>
      <Paper sx={{ width: '100%', mb: 2 }}>
        <Toolbar sx={{ pl: { sm: 2 }, pr: { xs: 1, sm: 2 }, gap: 2, flexWrap: 'wrap', py: 1 }}>
          <Typography sx={{ flex: '1 1 auto' }} variant="h6" component="div">
            {t('admin.title')}
          </Typography>
          <TextField
            size="small"
            placeholder={t('admin.search')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
              },
            }}
            sx={{ minWidth: 260 }}
          />
          <Button variant="contained" startIcon={<PersonAddIcon />} onClick={() => setDialog('new')}>
            {t('admin.newManager')}
          </Button>
        </Toolbar>
        <TableContainer>
          <Table sx={{ minWidth: 650 }}>
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 'bold' }}>{t('fields.name')}</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>{t('fields.email')}</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>{t('fields.idNumber')}</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>{t('fields.phone')}</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>{t('fields.role')}</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>{t('fields.branch')}</TableCell>
                <TableCell align="center" sx={{ fontWeight: 'bold' }}>
                  {t('common:table.actions')}
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} align="center">
                    {t('admin.empty')}
                  </TableCell>
                </TableRow>
              )}
              {filtered.map((row) => (
                <TableRow hover key={row.id}>
                  <TableCell>{row.name}</TableCell>
                  <TableCell>{row.email}</TableCell>
                  <TableCell>{row.id_number}</TableCell>
                  <TableCell>{row.phone}</TableCell>
                  <TableCell>
                    <Chip size="small" label={t(`roles.${row.role_id}`, { defaultValue: row.role })} color={roleColor[row.role_id]} />
                  </TableCell>
                  <TableCell>{row.branch || (row.role_id === 2 ? t('admin.noBranch') : '')}</TableCell>
                  <TableCell align="center">
                    <Tooltip title={t('admin.edit')}>
                      <IconButton color="primary" onClick={() => setDialog(row)}>
                        <EditIcon />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
      {/* la key reinicia el formulario para cada usuario */}
      {dialog && (
        <UserFormDialog
          key={dialog === 'new' ? 'new' : dialog.id}
          user={dialog === 'new' ? null : dialog}
          branches={branches}
          onClose={() => setDialog(null)}
          onSaved={saved}
        />
      )}
    </>
  );
}
