import { useEffect, useState } from 'react';
import Paper from '@mui/material/Paper';
import FormControl from '@mui/material/FormControl';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import { FormHelperText } from '@mui/material';
import { useForm, Controller } from 'react-hook-form';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import * as yup from 'yup';
import { yupResolver } from '@hookform/resolvers/yup';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import ProductService from '../../services/ProductService';
import { useTranslation } from 'react-i18next';
import CategoryService from '../../services/CategoryService';
import ImageService from '../../services/ImageService';
import { SelectCategory } from './Form/SelectCategory';
import { SelectDeliveryFormat } from './Form/SelectDeliveryFormat';

export function UpdateProduct() {
  const navigate = useNavigate();
  const { t } = useTranslation('product');
  const routeParams = useParams();
  const id = routeParams.id || null;
  //url de las imágenes que están en el API
  const BASE_URL = import.meta.env.VITE_BASE_URL + 'uploads';
  const [values, setValores] = useState(null);
  useEffect(() => {
    if (id != undefined && !isNaN(Number(id))) {
      ProductService.getProductById(id)
        .then((response) => {
          console.log(response.data);
          //el form ocupa el código del formato de entrega
          setValores({
            id: response.data.id,
            name: response.data.name,
            description: response.data.description,
            price: response.data.price,
            category_id: response.data.category_id,
            delivery_format: response.data.delivery_format_code,
            delivery_days: response.data.delivery_days,
          });
          //si ya tiene imagen se enseña
          if (response.data.image_path) {
            setFileURL(`${BASE_URL}/${response.data.image_path}`);
          }
        })
        .catch((error) => {
          console.log(error);
          setError(error);
        });
    }
  }, [id, BASE_URL]);
  //validaciones
  const productSchema = yup.object({
    name: yup
      .string()
      .required(t('validation.nameRequired'))
      .min(3, t('validation.nameMin'))
      .max(120, t('validation.nameMax')),
    description: yup
      .string()
      .required(t('validation.descriptionRequired'))
      .min(10, t('validation.descriptionMin')),
    price: yup
      .number()
      .typeError(t('common:validation.number'))
      .required(t('validation.priceRequired'))
      .positive(t('validation.pricePositive')),
    category_id: yup
      .number()
      .typeError(t('validation.categorySelect'))
      .required(t('validation.categoryRequired')),
    delivery_format: yup.string().required(t('validation.deliveryFormatRequired')),
    delivery_days: yup
      .number()
      .typeError(t('common:validation.number'))
      .required(t('validation.deliveryDaysRequired'))
      .integer(t('common:validation.integer'))
      .min(0, t('common:validation.notNegative'))
      .max(30, t('validation.deliveryDaysMax')),
  });
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      name: '',
      description: '',
      price: '',
      category_id: '',
      delivery_format: '',
      delivery_days: '',
    },
    values,
    resolver: yupResolver(productSchema),
  });

  const [error, setError] = useState('');
  const onError = (errors, e) => console.log(errors, e);

  //imagen escogida y su vista previa
  const [file, setFile] = useState(null);
  const [fileURL, setFileURL] = useState(null);
  function handleChange(e) {
    if (e.target.files && e.target.files[0]) {
      setFileURL(URL.createObjectURL(e.target.files[0]));
      setFile(e.target.files[0]);
    }
  }
  //si escogió otra imagen se sube después de guardar los datos
  const saveImage = (idProduct) => {
    if (!file) {
      return navigate('/product-table');
    }
    let formData = new FormData();
    formData.append('file', file);
    formData.append('type', 'product');
    formData.append('id', idProduct);
    ImageService.createImage(formData)
      .then(() => navigate('/product-table'))
      .catch((error) => {
        console.log(error);
        //si falla la imagen se queda en el form
        toast.error(typeof error.response?.data === 'string' ? error.response.data : t('messages.imageError'));
      });
  };

  const onSubmit = (DataForm) => {
    console.log('Formulario:');
    console.log(DataForm);
    try {
      //DataForm ya trae el id porque viene en values
      ProductService.updateProduct(DataForm)
        .then((response) => {
          if (response.data != null) {
            toast.success(t('messages.updated', { id: response.data.id, name: response.data.name }), {
              duration: 4000,
              position: 'top-center',
            });
            saveImage(response.data.id);
          }
        })
        .catch((error) => {
          console.log(error);
          //el API manda el mensaje del error
          toast.error(
            typeof error.response?.data === 'string' && error.response.data
              ? error.response.data
              : t('messages.updateError'),
          );
        });
    } catch (error) {
      console.error(error);
    }
  };

  const [dataCategory, setDataCategory] = useState({});
  const [loadedCategory, setLoadedCategory] = useState(false);
  useEffect(() => {
    CategoryService.getCategories()
      .then((response) => {
        console.log(response);
        setDataCategory(response.data);
        setLoadedCategory(true);
      })
      .catch((error) => {
        console.log(error);
        setError(error);
        setLoadedCategory(false);
      });
  }, []);

  if (error) return <p>{t('common:error', { message: error.message })}</p>;
  return (
    //el formulario va en una tarjeta blanca centrada
    <Paper sx={{ p: { xs: 2, md: 4 }, maxWidth: 1100, mx: 'auto' }}>
      <form onSubmit={handleSubmit(onSubmit, onError)} noValidate>
        <Grid container spacing={1}>
          <Grid size={12}>
            <Typography variant="h5" gutterBottom>
              {t('form.updateTitle')}
            </Typography>
          </Grid>
          <Grid size={{ xs: 12, sm: 8 }}>
            <FormControl variant="outlined" fullWidth sx={{ m: 1 }}>
              <Controller
                name="name"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    id="name"
                    label={t('fields.name')}
                    error={Boolean(errors.name)}
                    helperText={errors.name ? errors.name.message : ' '}
                  />
                )}
              />
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <FormControl variant="outlined" fullWidth sx={{ m: 1 }}>
              <Controller
                name="price"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    id="price"
                    label={t('fields.priceColones')}
                    error={Boolean(errors.price)}
                    helperText={errors.price ? errors.price.message : ' '}
                  />
                )}
              />
            </FormControl>
          </Grid>
          <Grid size={12}>
            <FormControl variant="outlined" fullWidth sx={{ m: 1 }}>
              <Controller
                name="description"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    id="description"
                    label={t('fields.description')}
                    multiline
                    rows={3}
                    error={Boolean(errors.description)}
                    helperText={errors.description ? errors.description.message : ' '}
                  />
                )}
              />
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <FormControl variant="outlined" fullWidth sx={{ m: 1 }}>
              {loadedCategory && (
                <Controller
                  name="category_id"
                  control={control}
                  render={({ field }) => <SelectCategory field={field} data={dataCategory} />}
                />
              )}
              <FormHelperText sx={{ color: 'error.main' }}>
                {errors.category_id ? errors.category_id.message : ' '}
              </FormHelperText>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <FormControl variant="outlined" fullWidth sx={{ m: 1 }}>
              <Controller
                name="delivery_format"
                control={control}
                render={({ field }) => <SelectDeliveryFormat field={field} />}
              />
              <FormHelperText sx={{ color: 'error.main' }}>
                {errors.delivery_format ? errors.delivery_format.message : ' '}
              </FormHelperText>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <FormControl variant="outlined" fullWidth sx={{ m: 1 }}>
              <Controller
                name="delivery_days"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    id="delivery_days"
                    label={t('fields.deliveryDays')}
                    error={Boolean(errors.delivery_days)}
                    helperText={errors.delivery_days ? errors.delivery_days.message : ' '}
                  />
                )}
              />
            </FormControl>
          </Grid>
          <Grid size={12}>
            {/* imagen opcional */}
            <FormControl variant="outlined" fullWidth sx={{ m: 1 }}>
              <Typography variant="subtitle1">{t('fields.image')}</Typography>
              <input type="file" accept="image/*" onChange={handleChange} />
            </FormControl>
            {fileURL && <img src={fileURL} width={300} alt={t('form.image')} />}
          </Grid>
          <Grid size={12}>
            <Button type="submit" variant="contained" color="secondary" sx={{ m: 1 }}>
              {t('common:actions.save')}
            </Button>
            <Button variant="outlined" sx={{ m: 1 }} onClick={() => navigate('/product-table')}>
              {t('common:actions.cancel')}
            </Button>
          </Grid>
        </Grid>
      </form>
    </Paper>
  );
}
