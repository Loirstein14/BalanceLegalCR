import { useEffect, useState, useContext } from 'react';
import Paper from '@mui/material/Paper';
import FormControl from '@mui/material/FormControl';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import Divider from '@mui/material/Divider';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormLabel from '@mui/material/FormLabel';
import { FormHelperText } from '@mui/material';
import { useForm, Controller } from 'react-hook-form';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import * as yup from 'yup';
import { yupResolver } from '@hookform/resolvers/yup';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import AppointmentService from '../../services/AppointmentService';
import { useTranslation } from 'react-i18next';
import { StatusChip } from '../Common/StatusChip';
import UserService from '../../services/UserService';
import ServiceService from '../../services/ServiceService';
import QuestionService from '../../services/QuestionService';
import { SelectClient } from './Form/SelectClient';
import { SelectBranchService } from './Form/SelectBranchService';
import { SelectAvailableHour } from './Form/SelectAvailableHour';
import BranchService from '../../services/BranchService';
import { SelectBranch } from '../Schedule/Form/SelectBranch';
import { UserContext } from '../../context/UserContext';
import { AppointmentSummary } from './Form/AppointmentSummary';

//registrar reserva del encargado o del cliente
export function CreateAppointment() {
  const navigate = useNavigate();
  const { t } = useTranslation('appointment');
  const { decodeToken, autorize } = useContext(UserContext);
  const userData = decodeToken();
  //el cliente escoge la sucursal y el encargado usa la suya
  const isClient = autorize({ requiredRoles: ['Cliente'] });
  //fecha de hoy en los dos formatos
  const today = format(new Date(), 'yyyy-MM-dd');
  const todayText = format(new Date(), t('common:dateFormat'));

  //validaciones
  const appointmentSchema = yup.object({
    //el cliente no escoge cliente y el encargado no escoge sucursal
    client_id: isClient
      ? yup.mixed().notRequired()
      : yup.number().typeError(t('validation.clientSelect')).required(t('validation.clientRequired')),
    branch_id: isClient
      ? yup.number().typeError(t('common:range.branchSelect')).required(t('common:range.branchRequired'))
      : yup.mixed().notRequired(),
    service_id: yup.number().typeError(t('validation.serviceSelect')).required(t('validation.serviceRequired')),
    date: yup
      .string()
      .required(t('common:range.dateRequired'))
      //la fecha no puede ser antes de hoy
      .test('fecha-no-pasada', t('common:range.datePast'), (value) => !value || value >= today),
    start_time: yup.string().required(t('validation.timeRequired')),
    //las reglas dependen del tipo de pregunta
    answers: yup.array().of(
      yup.object({
        answer_text: yup
          .string()
          .trim()
          .when(['answer_type', 'is_required'], ([answerType, isRequired], schema) => {
            let regla = schema;
            if (isRequired) {
              regla = regla.required(t('validation.answerRequired'));
            }
            if (answerType === 'number') {
              regla = regla.matches(/^\d+$/, {
                message: t('validation.answerNumber'),
                excludeEmptyString: true,
              });
            }
            return regla;
          }),
      }),
    ),
    //observaciones opcionales
    notes: yup.string().trim().max(500, t('validation.notesMax')),
  });
  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: {
      client_id: '',
      branch_id: '',
      service_id: '',
      date: '',
      start_time: '',
      answers: [],
      notes: '',
    },
    resolver: yupResolver(appointmentSchema),
  });

  const [error, setError] = useState('');
  const onError = (errors, e) => console.log(errors, e);

  //encargado y su sucursal
  const [manager, setManager] = useState(null);
  const [dataServices, setDataServices] = useState([]);
  useEffect(() => {
    if (isClient) return;
    AppointmentService.getManager()
      .then((response) => {
        console.log(response);
        setManager(response.data);
        //con la sucursal se cargan los servicios que da
        return ServiceService.getServicesByBranch(response.data.branch_id);
      })
      .then((response) => {
        setDataServices(response.data);
      })
      .catch((error) => {
        console.log(error);
        setError(error);
      });
  }, [isClient]);

  //el cliente escoge entre todas las sucursales
  const [dataBranches, setDataBranches] = useState([]);
  useEffect(() => {
    if (!isClient) return;
    BranchService.getBranches()
      .then((response) => setDataBranches(response.data))
      .catch((error) => {
        console.log(error);
        setError(error);
      });
  }, [isClient]);

  //con la sucursal del cliente se cargan los servicios que da
  const branchId = watch('branch_id');
  useEffect(() => {
    if (!isClient) return;
    setValue('service_id', '');
    setDataServices([]);
    if (!branchId) return;
    ServiceService.getServicesByBranch(branchId)
      .then((response) => setDataServices(response.data))
      .catch((error) => console.log(error));
  }, [isClient, branchId, setValue]);

  //estado inicial con su color
  const [status, setStatus] = useState(null);
  useEffect(() => {
    AppointmentService.getInitialStatus()
      .then((response) => setStatus(response.data))
      .catch((error) => {
        console.log(error);
        setError(error);
      });
  }, []);

  const [dataClients, setDataClients] = useState([]);
  const [loadedClients, setLoadedClients] = useState(false);
  useEffect(() => {
    if (isClient) return;
    UserService.getCustomers()
      .then((response) => {
        setDataClients(response.data);
        setLoadedClients(true);
      })
      .catch((error) => {
        console.log(error);
        setError(error);
      });
  }, [isClient]);

  //preguntas de la reserva
  const [questions, setQuestions] = useState([]);
  useEffect(() => {
    QuestionService.getQuestions()
      .then((response) => {
        setQuestions(response.data);
        //una respuesta vacía por pregunta
        setValue(
          'answers',
          response.data.map((question) => ({
            question_id: question.id,
            answer_type: question.answer_type,
            is_required: question.is_required === 1,
            answer_text: '',
          })),
        );
      })
      .catch((error) => {
        console.log(error);
        setError(error);
      });
  }, [setValue]);

  //horas libres según la fecha y el servicio
  const date = watch('date');
  const serviceId = watch('service_id');
  //solo se consulta si ya hay servicio y una fecha válida
  const readyHours = Boolean(serviceId) && Boolean(date) && date >= today && (!isClient || Boolean(branchId));
  const [hours, setHours] = useState([]);
  const [hoursMessage, setHoursMessage] = useState('');
  //sirve para recargar las horas
  const [reloadHours, setReloadHours] = useState(0);
  useEffect(() => {
    //si cambia la fecha o el servicio se borra la hora
    setValue('start_time', '');
    if (!readyHours) return;
    //para que una respuesta vieja no pise la nueva
    let active = true;
    AppointmentService.getAvailableHours(date, serviceId, isClient ? branchId : null)
      .then((response) => {
        if (active) {
          setHours(response.data);
          setHoursMessage('');
        }
      })
      .catch((error) => {
        //si no hay horas el API responde 400 con el mensaje
        if (active) {
          setHours([]);
          setHoursMessage(
            typeof error.response?.data === 'string' ? error.response.data : t('messages.hoursError'),
          );
        }
      });
    return () => {
      active = false;
    };
  }, [date, serviceId, branchId, isClient, readyHours, reloadHours, setValue]);

  const onSubmit = (DataForm) => {
    console.log('Formulario:');
    console.log(DataForm);
    //solo se manda question_id y answer_text
    const appointment = {
      //el API usa el cliente del token si es cliente
      client_id: isClient ? userData.id : DataForm.client_id,
      branch_id: isClient ? DataForm.branch_id : null,
      service_id: DataForm.service_id,
      date: DataForm.date,
      start_time: DataForm.start_time,
      answers: DataForm.answers.map((answer) => ({
        question_id: answer.question_id,
        answer_text: answer.answer_text.trim(),
      })),
      notes: DataForm.notes.trim(),
    };
    try {
      AppointmentService.createAppointment(appointment)
        .then((response) => {
          if (response.data != null) {
            toast.success(
              t('messages.created', {
                id: response.data.id,
                client: response.data.client,
                date: response.data.appointment_date,
                time: response.data.time_range,
                invoice: response.data.invoice_id,
              }),
              {
                duration: 5000,
                position: 'top-center',
              },
            );
            return navigate('/appointment');
          }
        })
        .catch((error) => {
          console.log(error);
          //el API manda el mensaje del error
          toast.error(
            typeof error.response?.data === 'string' && error.response.data
              ? error.response.data
              : t('messages.createError'),
            { duration: 6000 },
          );
          //se recargan las horas por si la que escogió ya no está libre
          setReloadHours((value) => value + 1);
        });
    } catch (error) {
      console.error(error);
    }
  };

  //texto de la pregunta en el idioma activo y si no existe el de la BD
  const questionText = (question) => t(`questions.${question.id}`, { defaultValue: question.question_text });

  //campo según el tipo de pregunta
  const answerInput = (question, index, field) => {
    const answerError = errors.answers?.[index]?.answer_text;
    if (question.answer_type === 'yes_no') {
      return (
        <>
          <FormLabel id={`answer-${question.id}`}>{questionText(question)}</FormLabel>
          <RadioGroup {...field} row aria-labelledby={`answer-${question.id}`}>
            {/* el valor se guarda en español y solo cambia lo que se ve */}
            <FormControlLabel value="Sí" control={<Radio />} label={t('common:actions.yes')} />
            <FormControlLabel value="No" control={<Radio />} label={t('common:actions.no')} />
          </RadioGroup>
          <FormHelperText sx={{ color: 'error.main' }}>{answerError ? answerError.message : ' '}</FormHelperText>
        </>
      );
    }
    return (
      <TextField
        {...field}
        id={`answer-${question.id}`}
        label={questionText(question)}
        type={question.answer_type === 'number' ? 'number' : 'text'}
        multiline={question.answer_type === 'text'}
        minRows={question.answer_type === 'text' ? 2 : undefined}
        slotProps={question.answer_type === 'number' ? { htmlInput: { min: 0, step: 1 } } : undefined}
        error={Boolean(answerError)}
        helperText={answerError ? answerError.message : ' '}
      />
    );
  };

  if (error) return <p>{t('common:error', { message: error.message })}</p>;
  return (
    //el formulario va en una tarjeta blanca centrada
    <Paper sx={{ p: { xs: 2, md: 4 }, maxWidth: 1100, mx: 'auto' }}>
      <form onSubmit={handleSubmit(onSubmit, onError)} noValidate>
        <Grid container spacing={1}>
          <Grid size={12} sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Typography variant="h5" gutterBottom sx={{ flexGrow: 1 }}>
              {t('form.title')}
            </Typography>
            {/* estado inicial con su color */}
            {status && (
              <StatusChip
                size="medium"
                label={t('form.status', { status: t(`common:appointmentStatus.${status.id}`, { defaultValue: status.name }) })}
                color={status.color_hex}
              />
            )}
          </Grid>
          {/* el cliente escoge la sucursal y al encargado le sale la suya */}
          <Grid size={{ xs: 12, sm: 4 }}>
            <FormControl variant="outlined" fullWidth sx={{ m: 1 }}>
              {isClient ? (
                <>
                  <Controller
                    name="branch_id"
                    control={control}
                    render={({ field }) => <SelectBranch field={field} data={dataBranches} />}
                  />
                  <FormHelperText sx={{ color: 'error.main' }}>
                    {errors.branch_id ? errors.branch_id.message : ' '}
                  </FormHelperText>
                </>
              ) : (
                <TextField
                  id="branch"
                  label={t('fields.branch')}
                  value={manager ? manager.branch : ''}
                  slotProps={{ input: { readOnly: true } }}
                />
              )}
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <FormControl variant="outlined" fullWidth sx={{ m: 1 }}>
              <TextField
                id="manager"
                label={isClient ? t('fields.client') : t('fields.manager')}
                value={isClient ? userData.name : manager ? manager.name : ''}
                slotProps={{ input: { readOnly: true } }}
              />
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <FormControl variant="outlined" fullWidth sx={{ m: 1 }}>
              <TextField
                id="created"
                label={t('fields.createdDate')}
                value={todayText}
                slotProps={{ input: { readOnly: true } }}
              />
            </FormControl>
          </Grid>
          {!isClient && (
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControl variant="outlined" fullWidth sx={{ m: 1 }}>
                {loadedClients && (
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
          )}
          <Grid size={{ xs: 12, sm: isClient ? 12 : 6 }}>
            <FormControl variant="outlined" fullWidth sx={{ m: 1 }}>
              <Controller
                name="service_id"
                control={control}
                render={({ field }) => <SelectBranchService field={field} data={dataServices} />}
              />
              <FormHelperText sx={{ color: 'error.main' }}>
                {errors.service_id ? errors.service_id.message : ' '}
              </FormHelperText>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <FormControl variant="outlined" fullWidth sx={{ m: 1 }}>
              <Controller
                name="date"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    id="date"
                    label={t('fields.appointmentDate')}
                    type="date"
                    slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: today } }}
                    error={Boolean(errors.date)}
                    helperText={errors.date ? errors.date.message : ' '}
                  />
                )}
              />
            </FormControl>
          </Grid>
          {/* solo las horas libres para ese servicio y esa fecha */}
          <Grid size={{ xs: 12, sm: 6 }}>
            <FormControl variant="outlined" fullWidth sx={{ m: 1 }}>
              <Controller
                name="start_time"
                control={control}
                render={({ field }) => (
                  <SelectAvailableHour
                    field={field}
                    data={readyHours ? hours : []}
                    disabled={!readyHours || hours.length === 0}
                  />
                )}
              />
              <FormHelperText sx={{ color: errors.start_time ? 'error.main' : 'text.secondary' }}>
                {errors.start_time
                  ? errors.start_time.message
                  : !readyHours
                    ? t('form.hoursHelp')
                    : hoursMessage || ' '}
              </FormHelperText>
            </FormControl>
          </Grid>
          <Grid size={12}>
            <Divider sx={{ my: 1 }} />
            <Typography variant="h6" sx={{ m: 1 }}>
              {t('form.questions')}
            </Typography>
          </Grid>
          {questions.map((question, index) => (
            <Grid size={{ xs: 12, sm: question.answer_type === 'text' ? 12 : 6 }} key={question.id}>
              <FormControl variant="outlined" fullWidth sx={{ m: 1 }}>
                <Controller
                  name={`answers.${index}.answer_text`}
                  control={control}
                  render={({ field }) => answerInput(question, index, field)}
                />
              </FormControl>
            </Grid>
          ))}
          {/* observaciones del cliente o del encargado */}
          <Grid size={12}>
            <FormControl variant="outlined" fullWidth sx={{ m: 1 }}>
              <Controller
                name="notes"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    id="notes"
                    label={t('fields.notes')}
                    multiline
                    minRows={2}
                    slotProps={{ htmlInput: { maxLength: 500 } }}
                    error={Boolean(errors.notes)}
                    helperText={errors.notes ? errors.notes.message : t('form.notesHelp')}
                  />
                )}
              />
            </FormControl>
          </Grid>
          {/* resumen del costo antes de confirmar */}
          <Grid size={12}>
            <AppointmentSummary
              service={dataServices.find((item) => item.id === serviceId)}
              taxRate={status?.tax_rate}
              date={date}
              time={watch('start_time')}
            />
          </Grid>
          <Grid size={12}>
            <Button type="submit" variant="contained" color="secondary" sx={{ m: 1 }}>
              {t('common:actions.save')}
            </Button>
            <Button variant="outlined" sx={{ m: 1 }} onClick={() => navigate('/appointment')}>
              {t('common:actions.cancel')}
            </Button>
          </Grid>
        </Grid>
      </form>
    </Paper>
  );
}
