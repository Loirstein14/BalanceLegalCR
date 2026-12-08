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
import Avatar from '@mui/material/Avatar';
import { alpha } from '@mui/material/styles';
import { Link, useLocation } from 'react-router-dom';
import logoBlanco from '../../assets/logo-balance-legal-blanco.png';
import { useTranslation } from 'react-i18next';
import { LanguageSelector } from './LanguageSelector';
import { ThemeToggle } from './ThemeToggle';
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

  //enlace activo según la ruta para marcarlo en el menú
  const { pathname } = useLocation();
  const isActive = (link) => pathname === link || pathname.startsWith(link + '/');
  const maintenanceActive = maintenanceVisible.some((item) => isActive(item.link));
  //estilo de cada enlace del menú con la lavanda cuando está activo
  const navSx = (active) => ({
    color: active ? 'secondary.main' : alpha('#FFFFFF', 0.85),
    fontWeight: active ? 700 : 500,
    px: 1.5,
    position: 'relative',
    '&:hover': { color: 'common.white', backgroundColor: alpha('#FFFFFF', 0.08) },
    '&::after': {
      content: '""',
      position: 'absolute',
      left: 12,
      right: 12,
      bottom: 2,
      height: 3,
      borderRadius: 3,
      backgroundColor: active ? 'secondary.main' : 'transparent',
    },
  });
  //iniciales del usuario para el avatar
  const initials = userData.name
    ? userData.name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((word) => word[0])
        .join('')
        .toUpperCase()
    : '';

  return (
    <Box className="no-print" sx={{ flexGrow: 1 }}>
      <AppBar position="sticky" sx={{ borderBottom: '1px solid', borderColor: alpha('#ABB0F4', 0.25) }}>
        <Toolbar sx={{ minHeight: { xs: 60, md: 68 } }}>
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
              <MenuItem key={index} component={Link} to={item.link} onClick={handleClosePrincipalMenu} selected={isActive(item.link)}>
                {t(item.name)}
              </MenuItem>
            ))}
            {maintenanceVisible.length > 0 && <ListSubheader>{t('nav.maintenance')}</ListSubheader>}
            {maintenanceVisible.map((item) => (
              <MenuItem key={item.link} component={Link} to={item.link} onClick={handleClosePrincipalMenu} selected={isActive(item.link)}>
                {t(item.name)}
              </MenuItem>
            ))}
          </Menu>

          <Tooltip title={t('nav.home')}>
            <Button
              component={Link}
              to="/"
              color="inherit"
              startIcon={<Box component="img" src={logoBlanco} alt={t('logoAlt')} sx={{ width: 34, height: 34 }} />}
              sx={{ mr: 3, px: 1 }}
            >
              <Box sx={{ textAlign: 'left', lineHeight: 1.1 }}>
                <Typography component="span" sx={{ fontWeight: 700, fontSize: '1.1rem', display: 'block', lineHeight: 1.2 }}>
                  Balance Legal
                </Typography>
                <Typography component="span" sx={{ fontSize: '0.7rem', letterSpacing: '0.18em', color: 'secondary.main', fontWeight: 600 }}>
                  COSTA RICA
                </Typography>
              </Box>
            </Button>
          </Tooltip>

          {/* menú para pantallas grandes */}
          <Box sx={{ flexGrow: 1, display: { xs: 'none', md: 'flex' }, gap: 0.5 }}>
            {navVisible.map((item, index) => (
              <Button key={index} component={Link} to={item.link} sx={navSx(isActive(item.link))}>
                {t(item.name)}
              </Button>
            ))}
            {maintenanceVisible.length > 0 && (
              <Button
                endIcon={<ArrowDropDownIcon />}
                aria-controls="menu-maintenance"
                aria-haspopup="true"
                onClick={(event) => setAnchorElMaintenance(event.currentTarget)}
                sx={navSx(maintenanceActive)}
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
                <MenuItem key={item.link} component={Link} to={item.link} onClick={handleCloseMaintenanceMenu} selected={isActive(item.link)}>
                  {t(item.name)}
                </MenuItem>
              ))}
            </Menu>
          </Box>
          {/* selector de idioma y usuario a la derecha */}
          <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', gap: 1 }}>
            <ThemeToggle />
            <LanguageSelector />
            <Tooltip title={userData.rol ? userData.email : t('user:login.title')}>
              <IconButton aria-controls="menu-user" aria-haspopup="true" onClick={(event) => setAnchorElUser(event.currentTarget)} sx={{ p: 0.5 }}>
                {/* con sesión salen las iniciales en lavanda */}
                <Avatar
                  sx={{
                    width: 36,
                    height: 36,
                    fontSize: '0.9rem',
                    fontWeight: 700,
                    bgcolor: userData.rol ? 'secondary.main' : alpha('#FFFFFF', 0.15),
                    color: userData.rol ? 'primary.dark' : 'common.white',
                  }}
                >
                  {initials || null}
                </Avatar>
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
