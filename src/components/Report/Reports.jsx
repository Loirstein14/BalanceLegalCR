import { useState } from 'react';
import Box from '@mui/material/Box';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import Typography from '@mui/material/Typography';
import { useTranslation } from 'react-i18next';
import { AppointmentReport } from './AppointmentReport';
import { IncomeReport } from './IncomeReport';

//página de reportes con una pestaña por reporte
export function Reports() {
  const { t } = useTranslation('report');
  const [tab, setTab] = useState(0);
  return (
    <Box sx={{ py: 2 }}>
      <Box className="no-print">
        <Typography variant="h5" component="h1" color="secondary" sx={{ fontWeight: 'bold', mb: 1 }}>
          {t('title')}
        </Typography>
        <Tabs value={tab} onChange={(e, value) => setTab(value)} sx={{ mb: 3 }}>
          <Tab label={t('appointments.tab')} />
          <Tab label={t('income.tab')} />
        </Tabs>
      </Box>
      {/* al cambiar de pestaña el reporte empieza de nuevo */}
      {tab === 0 ? <AppointmentReport /> : <IncomeReport />}
    </Box>
  );
}
