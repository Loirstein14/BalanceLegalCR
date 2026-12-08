import { useEffect, useState, useContext } from 'react';
import { styled } from '@mui/material/styles';
import FormControl from '@mui/material/FormControl';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import Paper from '@mui/material/Paper';
import Box from '@mui/material/Box';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell, { tableCellClasses } from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TableFooter from '@mui/material/TableFooter';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import { FormHelperText } from '@mui/material';
import { useForm, Controller, useFieldArray } from 'react-hook-form';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import * as yup from 'yup';
import { yupResolver } from '@hookform/resolvers/yup';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import InvoiceService from '../../services/InvoiceService';
import { useTranslation } from 'react-i18next';
import { money } from '../../i18n/format';
import UserService from '../../services/UserService';
import ServiceService from '../../services/ServiceService';
import ProductService from '../../services/ProductService';
import { SelectClient } from '../Appointment/Form/SelectClient';
import { SelectItem } from './Form/SelectItem';
import { DollarTotal } from './DollarTotal';
import BranchService from '../../services/BranchService';
import { SelectBranch } from '../Schedule/Form/SelectBranch';
import { UserContext } from '../../context/UserContext';
import { sendInvoicePdf } from './Pdf/invoicePdfFile';

//celdas igual que el Cart del profe
const StyledTableCell = styled(TableCell)(({ theme }) => ({
  [`&.${tableCellClasses.head}`]: {
    //azul oscuro en los dos temas
    backgroundColor: theme.vars.palette.primary.dark,
    color: theme.palette.common.white,
    fontWeight: 'bold',
  },
  [`&.${tableCellClasses.body}`]: {
    fontSize: 14,
  },
  [`&.${tableCellClasses.footer}`]: {
    fontSize: 15,
    color: theme.vars.palette.text.primary,
  },
}));

//redondear a 2 decimales igual que la BD y el API
const round2 = (value) => Math.round(value * 100) / 100;

//registrar factura y también facturar proforma
export function CreateInvoice() {
  const navigate = useNavigate();
  const { t } = useTranslation('invoice');
  //el administrador escoge la sucursal y el encargado usa la suya
  const { autorize } = useContext(UserContext);
  const isAdmin = autorize({ requiredRoles: ['Administrador'] });
  //si la ruta trae id es que se está facturando esa proforma
  const routeParams = useParams();
  const id = routeParams.id || null;
  const isProforma = id !== null;
  //fecha de hoy dd/mm/aaaa
  const todayText = format(new Date(), t('common:dateFormat'));

  //validaciones
  const invoiceSchema = yup.object({
    client_id: yup.number().typeError(t('validation.clientSelect')).required(t('validation.clientRequired')),
    items: yup
      .array()
      .of(
        yup.object({
          item: yup.string().required(t('validation.itemRequired')),
          quantity: yup
            .number()
            .typeError(t('common:validation.number'))
            .required(t('validation.quantityRequired'))
            .integer(t('common:validation.integer'))
            .min(1, t('validation.quantityMin'))
            .max(999, t('validation.quantityMax')),
        }),
      )
      .min(1, t('validation.itemsMin'))
      //que no se repita el mismo producto o servicio en dos líneas
      .test('sin-repetidos', t('validation.itemsRepeated'), (items) => {
        const keys = items.map((line) => line.item).filter((key) => key !== '');
        return new Set(keys).size === keys.length;
      }),
  });
  //datos de la proforma para precargar el form
  const [proforma, setProforma] = useState(null);
  const [proformaValues, setProformaValues] = useState(null);
  const {
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: {
      client_id: '',
      //arranca con una línea vacía
      items: [{ item: '', quantity: 1 }],
    },
    //se precarga con la proforma
    values: proformaValues,
    resolver: yupResolver(invoiceSchema),
  });
  //líneas de la factura igual que los actores
  const { fields, append, remove } = useFieldArray({
    control,
    name: 'items',
  });

  const [error, setError] = useState('');
  const onError = (errors, e) => console.log(errors, e);

  //quien emite sucursal e impuesto
  const [header, setHeader] = useState(null);
  useEffect(() => {
    InvoiceService.getHeader()
      .then((response) => {
        console.log(response);
        setHeader(response.data);
      })
      .catch((error) => {
        console.log(error);
        setError(error);
      });
  }, []);

  //sucursales para el administrador
  const [dataBranches, setDataBranches] = useState([]);
  const [adminBranch, setAdminBranch] = useState('');
  useEffect(() => {
    if (!isAdmin) return;
    BranchService.getBranches()
      .then((response) => setDataBranches(response.data))
      .catch((error) => console.log(error));
  }, [isAdmin]);
  //la del encargado la de la proforma o la que escoge el administrador
  const branchId = header?.branch_id || proforma?.branch_id || adminBranch;

  //catálogo de servicios de la sucursal y productos
  const [catalog, setCatalog] = useState([]);
  useEffect(() => {
    if (!branchId) return;
    let services = [];
    ServiceService.getServicesByBranch(branchId)
      //si la sucursal no tiene servicios solo se ofrecen productos
      .catch(() => ({ data: [] }))
      .then((response) => {
        services = response.data.map((row) => ({ key: 'S-' + row.id, type: 'S', id: row.id, name: row.name, price: row.price }));
        return ProductService.getProducts();
      })
      .then((response) => {
        const products = response.data.map((row) => ({ key: 'P-' + row.id, type: 'P', id: row.id, name: row.name, price: row.price }));
        setCatalog([...services, ...products]);
      })
      .catch((error) => {
        console.log(error);
        setError(error);
      });
  }, [branchId]);

  //cargar la proforma en el form
  useEffect(() => {
    if (!id) return;
    InvoiceService.getInvoiceById(id)
      .then((response) => {
        console.log(response);
        //solo se factura si todavía es proforma
        if (response.data.status_id !== 1) {
          toast.error(`${response.data.number} ya no es una proforma (estado: ${response.data.status})`);
          navigate('/invoice');
          return;
        }
        setProforma(response.data);
        //cliente y líneas de la proforma
        setProformaValues({
          client_id: response.data.client_id,
          items: response.data.items.map((line) => ({
            item: line.service_id ? 'S-' + line.service_id : 'P-' + line.product_id,
            quantity: line.quantity,
          })),
        });
      })
      .catch((error) => {
        console.log(error);
        setError(error);
      });
  }, [id, navigate]);

  const [dataClients, setDataClients] = useState([]);
  const [loadedClients, setLoadedClients] = useState(false);
  useEffect(() => {
    UserService.getCustomers()
      .then((response) => {
        setDataClients(response.data);
        setLoadedClients(true);
      })
      .catch((error) => {
        console.log(error);
        setError(error);
      });
  }, []);

  //watch trae las líneas cada vez que cambian
  const items = watch('items');
  const taxRate = header ? Number(header.tax_rate) : 0;
  //subtotal impuesto y total de una línea
  const lineValues = (line) => {
    const row = catalog.find((item) => item.key === line.item);
    const price = row ? Number(row.price) : 0;
    const quantity = /^\d+$/.test(String(line.quantity)) ? Number(line.quantity) : 0;
    const subtotal = round2(price * quantity);
    const tax = round2((subtotal * taxRate) / 100);
    return { price, subtotal, tax, total: round2(subtotal + tax) };
  };
  //totales con reduce igual que el carrito
  const totals = items.reduce(
    (acc, line) => {
      const values = lineValues(line);
      return {
        subtotal: acc.subtotal + values.subtotal,
        tax: acc.tax + values.tax,
        total: acc.total + values.total,
      };
    },
    { subtotal: 0, tax: 0, total: 0 },
  );
  //productos y servicios que ya están en alguna línea
  const used = items.map((line) => line.item);

  //asProforma dice si se guarda como proforma o se factura
  const onSubmit = (DataForm, asProforma) => {
    console.log('Formulario:');
    console.log(DataForm);
    //los precios los pone el API
    const invoice = {
      client_id: DataForm.client_id,
      branch_id: branchId,
      items: DataForm.items.map((line) => {
        const [type, id] = line.item.split('-');
        return {
          product_id: type === 'P' ? Number(id) : null,
          service_id: type === 'S' ? Number(id) : null,
          quantity: Number(line.quantity),
        };
      }),
    };
    //si es proforma se actualiza y si no se crea
    const request = isProforma
      ? InvoiceService.issueProforma({ id: Number(id), items: invoice.items, is_proforma: asProforma })
      : InvoiceService.createInvoice({ ...invoice, is_proforma: asProforma });
    try {
      request
        .then((response) => {
          if (response.data != null) {
            //mensaje según lo que se hizo
            const total = money(response.data.total);
            let mensaje = t('messages.created', { number: response.data.number, client: response.data.client_name, total });
            if (asProforma) {
              mensaje = t('messages.proformaSaved', { number: response.data.number, client: response.data.client_name, total });
            } else if (isProforma) {
              mensaje = t('messages.proformaIssued', { id, number: response.data.number, total });
            }
            toast.success(
              mensaje,
              {
                duration: 5000,
                position: 'top-center',
              },
            );
            if (asProforma) return navigate('/invoice');
            //la factura en firme se manda sola al correo del cliente
            const issued = response.data;
            toast
              .promise(sendInvoicePdf(issued, t), {
                loading: t('messages.emailSending'),
                success: t('messages.emailSent', { number: issued.number, email: issued.client_email }),
                error: (error) =>
                  typeof error.response?.data === 'string' && error.response.data ? error.response.data : t('messages.emailError'),
              })
              .catch((error) => console.log(error))
              //se abre el detalle cuando ya se intentó el envío
              .finally(() => navigate(`/invoice/${issued.id}`));
          }
        })
        .catch((error) => {
          console.log(error);
          toast.error(
            typeof error.response?.data === 'string' && error.response.data
              ? error.response.data
              : t('messages.createError'),
            { duration: 6000 },
          );
        });
    } catch (error) {
      console.error(error);
    }
  };

  if (error) return <p>{t('common:error', { message: error.message })}</p>;
  return (
    //el formulario va en una tarjeta blanca centrada
    <Paper sx={{ p: { xs: 2, md: 4 }, maxWidth: 1100, mx: 'auto' }}>
      {/* con enter se guarda como proforma para no facturar por error */}
      <form onSubmit={handleSubmit((data) => onSubmit(data, true), onError)} noValidate>
        <Grid container spacing={1}>
          <Grid size={12}>
            <Typography variant="h5" gutterBottom>
              {isProforma ? t('form.proformaTitle', { id }) : t('form.title')}
            </Typography>
            {proforma && proforma.appointment_id && (
              <Typography variant="body2" color="text.secondary">
                {t('form.fromAppointment', { id: proforma.appointment_id })}
              </Typography>
            )}
            {isProforma && (
              <Typography variant="body2" color="text.secondary">
                {t('form.proformaHelp')}
              </Typography>
            )}
          </Grid>
          {/* encabezado de la factura */}
          <Grid size={{ xs: 12, sm: 4 }}>
            <FormControl variant="outlined" fullWidth sx={{ m: 1 }}>
              <TextField id="date" label={t('fields.date')} value={todayText} slotProps={{ input: { readOnly: true } }} />
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <FormControl variant="outlined" fullWidth sx={{ m: 1 }}>
              {isAdmin && !isProforma ? (
                <SelectBranch field={{ value: adminBranch, onChange: (e) => setAdminBranch(e.target.value) }} data={dataBranches} />
              ) : (
                <TextField
                  id="branch"
                  label={t('fields.branch')}
                  value={proforma ? proforma.branch_name : header ? header.branch || '' : ''}
                  slotProps={{ input: { readOnly: true } }}
                />
              )}
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <FormControl variant="outlined" fullWidth sx={{ m: 1 }}>
              <TextField
                id="manager"
                label={isAdmin ? t('fields.issuer') : t('fields.manager')}
                value={header ? header.name : ''}
                slotProps={{ input: { readOnly: true } }}
              />
            </FormControl>
          </Grid>
          <Grid size={12}>
            <FormControl variant="outlined" fullWidth sx={{ m: 1 }}>
              {/* en la proforma el cliente no se cambia */}
              {isProforma && (
                <TextField
                  id="client"
                  label={t('fields.client')}
                  value={proforma ? `${proforma.client_name} — ${proforma.client_email}` : ''}
                  slotProps={{ input: { readOnly: true } }}
                />
              )}
              {!isProforma && loadedClients && (
                <Controller
                  name="client_id"
                  control={control}
                  render={({ field }) => <SelectClient field={field} data={dataClients} />}
                />
              )}
              <FormHelperText sx={{ color: 'error.main' }}>
                {errors.client_id ? errors.client_id.message : ' '}
              </FormHelperText>
            </FormControl>
          </Grid>
          <Grid size={12} sx={{ m: 1 }}>
            <TableContainer component={Paper}>
              <Table size="small" aria-label={t('form.lines')}>
                <TableHead>
                  <TableRow>
                    <StyledTableCell sx={{ width: '34%' }}>{t('fields.item')}</StyledTableCell>
                    <StyledTableCell align="right">{t('fields.price')}</StyledTableCell>
                    <StyledTableCell align="center" sx={{ width: 110 }}>
                      {t('fields.quantity')}
                    </StyledTableCell>
                    <StyledTableCell align="right">{t('fields.subtotal')}</StyledTableCell>
                    <StyledTableCell align="right">{t('fields.tax', { rate: taxRate })}</StyledTableCell>
                    <StyledTableCell align="right">{t('fields.total')}</StyledTableCell>
                    <StyledTableCell align="center">{t('common:actions.delete')}</StyledTableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {fields.map((field, index) => {
                    const values = lineValues(items[index] || {});
                    const lineErrors = errors.items?.[index];
                    return (
                      //field id sirve de key para la fila
                      <TableRow key={field.id}>
                        <StyledTableCell>
                          <Controller
                            name={`items.${index}.item`}
                            control={control}
                            render={({ field }) => (
                              <SelectItem field={field} data={catalog} used={used} error={Boolean(lineErrors?.item)} />
                            )}
                          />
                          <FormHelperText sx={{ color: 'error.main' }}>
                            {lineErrors?.item ? lineErrors.item.message : ''}
                          </FormHelperText>
                        </StyledTableCell>
                        {/* al escoger el producto o servicio sale el precio */}
                        <StyledTableCell align="right">{money(values.price)}</StyledTableCell>
                        <StyledTableCell align="center">
                          <Controller
                            name={`items.${index}.quantity`}
                            control={control}
                            render={({ field }) => (
                              <TextField
                                {...field}
                                type="number"
                                size="small"
                                slotProps={{ htmlInput: { min: 0, max: 999, step: 1 } }}
                                error={Boolean(lineErrors?.quantity)}
                                helperText={lineErrors?.quantity ? lineErrors.quantity.message : ''}
                                onChange={(e) => {
                                  //con cantidad 0 se quita la línea
                                  if (e.target.value !== '' && Number(e.target.value) === 0) {
                                    remove(index);
                                    toast(t('form.lineRemoved'));
                                  } else {
                                    field.onChange(e);
                                  }
                                }}
                              />
                            )}
                          />
                        </StyledTableCell>
                        <StyledTableCell align="right">{money(values.subtotal)}</StyledTableCell>
                        <StyledTableCell align="right">{money(values.tax)}</StyledTableCell>
                        <StyledTableCell align="right">{money(values.total)}</StyledTableCell>
                        <StyledTableCell align="center">
                          <Tooltip title={t('form.removeLine')}>
                            <IconButton color="error" onClick={() => remove(index)}>
                              <DeleteIcon />
                            </IconButton>
                          </Tooltip>
                        </StyledTableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
                <TableFooter>
                  <TableRow>
                    <StyledTableCell colSpan={3}>
                      <Button
                        variant="outlined"
                        startIcon={<AddIcon />}
                        onClick={() => append({ item: '', quantity: 1 })}
                      >
                        {t('form.addLine')}
                      </Button>
                    </StyledTableCell>
                    <StyledTableCell align="right">
                      <Typography variant="caption" sx={{ display: 'block' }}>
                        {t('fields.subtotal')}
                      </Typography>
                      {money(totals.subtotal)}
                    </StyledTableCell>
                    <StyledTableCell align="right">
                      <Typography variant="caption" sx={{ display: 'block' }}>
                        {t('fields.taxTotal')}
                      </Typography>
                      {money(totals.tax)}
                    </StyledTableCell>
                    <StyledTableCell align="right" sx={{ fontWeight: 'bold' }}>
                      <Typography variant="caption" sx={{ display: 'block' }}>
                        {t('fields.totalToPay')}
                      </Typography>
                      {money(totals.total)}
                    </StyledTableCell>
                    <StyledTableCell />
                  </TableRow>
                </TableFooter>
              </Table>
            </TableContainer>
            {/* errores de toda la lista */}
            <FormHelperText sx={{ color: 'error.main', ml: 1 }}>
              {errors.items?.message || errors.items?.root?.message || ' '}
            </FormHelperText>
            {/* total en dólares en tiempo real */}
            <Box sx={{ mr: 2 }}>
              <DollarTotal total={totals.total} />
            </Box>
          </Grid>
          <Grid size={12}>
            <Button type="submit" variant="outlined" color="primary" sx={{ m: 1 }}>
              {t('form.saveProforma')}
            </Button>
            <Button
              variant="contained"
              color="secondary"
              sx={{ m: 1 }}
              onClick={handleSubmit((data) => onSubmit(data, false), onError)}
            >
              {t('form.issue')}
            </Button>
            <Button variant="outlined" sx={{ m: 1 }} onClick={() => navigate('/invoice')}>
              {t('common:actions.cancel')}
            </Button>
          </Grid>
        </Grid>
      </form>
    </Paper>
  );
}
