import React, { useContext } from 'react';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Tooltip from '@mui/material/Tooltip';
import MenuIcon from '@mui/icons-material/Menu';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';
import ListSubheader from '@mui/material/ListSubheader';
import Divider from '@mui/material/Divider';
import AccountCircle from '@mui/icons-material/AccountCircle';
import { Link } from 'react-router-dom';
import logoBlanco from '../../assets/logo-balance-legal-blanco.png';
import { useTranslation } from 'react-i18next';
import { LanguageSelector } from './LanguageSelector';
import { UserContext } from '../../context/UserContext';

//nombres de los roles iguales a la tabla roles
const ADMIN = 'Administrador';
const MANAGER = 'Encargado';
const CLIENT = 'Cliente';

//enlaces del menú principal sin roles es público
const navItems = [
  { name: 'nav.dashboard', link: '/dashboard', roles: [ADMIN, MANAGER] },
  { name: 'nav.products', link: '/product' }, //catálogo en cards
  { name: 'nav.services', link: '/service' },
  { name: 'nav.appointments', link: '/appointment', roles: [ADMIN, MANAGER, CLIENT] },
  { name: 'nav.agenda', link: '/agenda', roles: [ADMIN, MANAGER] },
  { name: 'nav.invoices', link: '/invoice', roles: [ADMIN, MANAGER, CLIENT] },
  { name: 'nav.reports', link: '/report', roles: [ADMIN, MANAGER] },
];

//submenú de mantenimientos
const maintenanceItems = [
  { name: 'nav.products', link: '/product-table', roles: [ADMIN] },
  { name: 'nav.services', link: '/service-table', roles: [ADMIN] },
  { name: 'nav.branches', link: '/branch-table', roles: [ADMIN] },
  { name: 'nav.schedules', link: '/schedule-table', roles: [ADMIN, MANAGER] },
  { name: 'nav.blocks', link: '/block-table', roles: [ADMIN, MANAGER] },
  { name: 'nav.users', link: '/user-table', roles: [ADMIN] },
];

export default function Header() {
  const { t } = useTranslation();
  const { decodeToken, autorize } = useContext(UserContext);
  const userData = decodeToken();
  //se enseña si es público o si el rol está en la lista
  const visible = (item) => !item.roles || autorize({ requiredRoles: item.roles });
  const navVisible = navItems.filter(visible);
  const maintenanceVisible = maintenanceItems.filter(visible);

  //menú del usuario
  const [anchorElUser, setAnchorElUser] = React.useState(null);
  const handleCloseUserMenu = () => {
    setAnchorElUser(null);
  };

  //menú principal responsivo
  const [anchorElPrincipal, setAnchorElPrincipal] = React.useState(null);

  const handleOpenPrincipalMenu = (event) => {
    setAnchorElPrincipal(event.currentTarget);
  };
  const handleClosePrincipalMenu = () => {
    setAnchorElPrincipal(null);
  };

  //abrir y cerrar el submenú
  const [anchorElMaintenance, setAnchorElMaintenance] = React.useState(null);
  const handleCloseMaintenanceMenu = () => {
    setAnchorElMaintenance(null);
  };

  return (
    <Box className="no-print" sx={{ flexGrow: 1 }}>
      <AppBar position="static" color="primary">
        <Toolbar>
          {/* menú para pantallas pequeñas */}
          <IconButton
            size="large"
            color="inherit"
            aria-controls="menu-appbar"
            aria-haspopup="true"
            onClick={handleOpenPrincipalMenu}
            sx={{ mr: 1, display: { xs: 'flex', md: 'none' } }}
          >
            <MenuIcon />
          </IconButton>
          <Menu
            id="menu-appbar"
            anchorEl={anchorElPrincipal}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
            keepMounted
            transformOrigin={{ vertical: 'top', horizontal: 'left' }}
            open={Boolean(anchorElPrincipal)}
            onClose={handleClosePrincipalMenu}
            sx={{ display: { xs: 'block', md: 'none' } }}
          >
            {navVisible.map((item, index) => (
              <MenuItem key={index} component={Link} to={item.link} onClick={handleClosePrincipalMenu}>
                <Typography sx={{ textAlign: 'center' }}>{t(item.name)}</Typography>
              </MenuItem>
            ))}
            {maintenanceVisible.length > 0 && <ListSubheader>{t('nav.maintenance')}</ListSubheader>}
            {maintenanceVisible.map((item) => (
              <MenuItem key={item.link} component={Link} to={item.link} onClick={handleClosePrincipalMenu}>
                <Typography sx={{ textAlign: 'center' }}>{t(item.name)}</Typography>
              </MenuItem>
            ))}
          </Menu>

          <Tooltip title={t('nav.home')}>
            <Button
              component={Link}
              to="/"
              color="inherit"
              startIcon={<Box component="img" src={logoBlanco} alt={t('logoAlt')} sx={{ width: 36, height: 36 }} />}
              sx={{ textTransform: 'none', mr: 2 }}
            >
              <Typography variant="h6" component="span" sx={{ fontWeight: 'bold' }}>
                Balance Legal CR
              </Typography>
            </Button>
          </Tooltip>

          {/* menú para pantallas grandes */}
          <Box sx={{ flexGrow: 1, display: { xs: 'none', md: 'flex' } }}>
            {navVisible.map((item, index) => (
              <Button key={index} component={Link} to={item.link} color="inherit">
                {t(item.name)}
              </Button>
            ))}
            {maintenanceVisible.length > 0 && (
              <Button
                color="inherit"
                endIcon={<ArrowDropDownIcon />}
                aria-controls="menu-maintenance"
                aria-haspopup="true"
                onClick={(event) => setAnchorElMaintenance(event.currentTarget)}
              >
                {t('nav.maintenance')}
              </Button>
            )}
            <Menu
              id="menu-maintenance"
              anchorEl={anchorElMaintenance}
              open={Boolean(anchorElMaintenance)}
              onClose={handleCloseMaintenanceMenu}
              anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
              transformOrigin={{ vertical: 'top', horizontal: 'left' }}
            >
              {maintenanceVisible.map((item) => (
                <MenuItem key={item.link} component={Link} to={item.link} onClick={handleCloseMaintenanceMenu}>
                  {t(item.name)}
                </MenuItem>
              ))}
            </Menu>
          </Box>
          {/* selector de idioma y usuario a la derecha */}
          <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center' }}>
            <LanguageSelector />
            <Tooltip title={userData.rol ? userData.email : t('user:login.title')}>
              <IconButton color="inherit" aria-controls="menu-user" aria-haspopup="true" onClick={(event) => setAnchorElUser(event.currentTarget)}>
                <AccountCircle />
              </IconButton>
            </Tooltip>
            <Menu
              id="menu-user"
              anchorEl={anchorElUser}
              open={Boolean(anchorElUser)}
              onClose={handleCloseUserMenu}
              anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
              transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            >
              {userData.rol
                ? [
                    <MenuItem key="info" disabled sx={{ flexDirection: 'column', alignItems: 'flex-start', opacity: '1 !important' }}>
                      <Typography variant="subtitle2">{userData.name}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {t(`user:roles.${userData.rol.id}`, { defaultValue: userData.rol.name })}
                        {userData.branch ? ' · ' + userData.branch : ''}
                      </Typography>
                    </MenuItem>,
                    <Divider key="divider" />,
                    <MenuItem key="logout" component={Link} to="/user/logout" onClick={handleCloseUserMenu}>
                      {t('user:menu.logout')}
                    </MenuItem>,
                  ]
                : [
                    <MenuItem key="login" component={Link} to="/user/login" onClick={handleCloseUserMenu}>
                      {t('user:menu.login')}
                    </MenuItem>,
                    <MenuItem key="signup" component={Link} to="/user/create" onClick={handleCloseUserMenu}>
                      {t('user:menu.signup')}
                    </MenuItem>,
                  ]}
            </Menu>
          </Box>
        </Toolbar>
      </AppBar>
    </Box>
  );
}
