import PropTypes from 'prop-types';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardMedia from '@mui/material/CardMedia';
import CardContent from '@mui/material/CardContent';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

CatalogCard.propTypes = {
  to: PropTypes.string,
  image: PropTypes.string,
  icon: PropTypes.node,
  overline: PropTypes.string,
  title: PropTypes.string,
  meta: PropTypes.node,
  price: PropTypes.string,
};
//tarjeta del catálogo que comparten productos y servicios
export function CatalogCard({ to, image, icon, overline, title, meta, price }) {
  const { t } = useTranslation();
  return (
    <Card
      sx={{
        height: '100%',
        '&:hover': { boxShadow: '0 10px 28px rgba(16, 24, 40, 0.12)', transform: 'translateY(-2px)' },
      }}
    >
      {/* toda la tarjeta abre el detalle */}
      <CardActionArea component={Link} to={to} sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}>
        {image ? (
          <CardMedia component="img" height="190" image={image} alt={title} sx={{ objectFit: 'cover' }} />
        ) : (
          //si no tiene imagen va un ícono sobre el azul del local
          <Box
            sx={{
              height: 190,
              background: 'linear-gradient(135deg, #1A3D6E 0%, #0F2A50 100%)',
              color: 'secondary.main',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              '& svg': { fontSize: 72 },
            }}
          >
            {icon}
          </Box>
        )}
        <CardContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
          <Typography variant="overline" sx={{ color: 'secondary.dark', lineHeight: 1.6 }}>
            {overline}
          </Typography>
          <Typography variant="subtitle1" component="h3" sx={{ fontWeight: 700, lineHeight: 1.3, color: 'text.primary' }}>
            {title}
          </Typography>
          <Box sx={{ flexGrow: 1 }} />
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', mt: 1.5 }}>
            <Box sx={{ color: 'text.secondary', fontSize: '0.85rem' }}>{meta}</Box>
            <Typography variant="h6" sx={{ fontWeight: 700, color: 'primary.main' }}>
              {price}
            </Typography>
          </Box>
        </CardContent>
        <Box
          sx={{
            px: 2,
            py: 1.25,
            borderTop: '1px solid',
            borderColor: 'divider',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            color: 'secondary.dark',
            fontWeight: 600,
            fontSize: '0.875rem',
          }}
        >
          {t('actions.viewDetail')}
          <ArrowForwardIcon fontSize="small" />
        </Box>
      </CardActionArea>
    </Card>
  );
}
