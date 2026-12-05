import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import LockIcon from '@mui/icons-material/Lock';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

//página cuando el rol no tiene permiso
export function Unauthorized() {
  const { t } = useTranslation('user');
  return (
    <Container component="main" maxWidth="sm" sx={{ mt: 8, mb: 2, textAlign: 'center' }}>
      <LockIcon color="secondary" sx={{ fontSize: 80 }} />
      <Typography component="h1" variant="h3" color="text.primary" gutterBottom>
        {t('unauthorized.title')}
      </Typography>
      <Typography variant="h6" color="text.secondary" sx={{ mb: 3 }}>
        {t('unauthorized.text')}
      </Typography>
      <Button component={Link} to="/" variant="contained">
        {t('common:nav.home')}
      </Button>
    </Container>
  );
}
