import React from 'react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
//Roboto local por si no hay internet para la letra Inter
import '@fontsource/roboto/400.css';
import '@fontsource/roboto/500.css';
import '@fontsource/roboto/700.css';
import './index.css';
//configuración de idiomas antes de pintar la app
import './i18n';
import { RouterProvider, createBrowserRouter } from 'react-router-dom'; 
import App from './App';
import { Home } from './components/Home/Home';
import { PageNotFound } from './components/Home/PageNotFound';
import { CatalogProducts } from './components/Product/CatalogProducts';
import { DetailProduct } from './components/Product/DetailProduct';
import TableProducts from './components/Product/TableProducts';
import TableInvoices from './components/Invoice/TableInvoices';
import { DetailInvoice } from './components/Invoice/DetailInvoice';
import { CreateInvoice } from './components/Invoice/CreateInvoice';
import { ListAppointments } from './components/Appointment/ListAppointments';
import { DetailAppointment } from './components/Appointment/DetailAppointment';
import { CreateAppointment } from './components/Appointment/CreateAppointment';
import TableServices from './components/Service/TableServices';
import { CatalogServices } from './components/Service/CatalogServices';
import { DetailService } from './components/Service/DetailService';
import { CreateService } from './components/Service/CreateService';
import { UpdateService } from './components/Service/UpdateService';
import { CreateProduct } from './components/Product/CreateProduct';
import { UpdateProduct } from './components/Product/UpdateProduct';
import TableBranches from './components/Branch/TableBranches';
import { DetailBranch } from './components/Branch/DetailBranch';
import { CreateBranch } from './components/Branch/CreateBranch';
import { UpdateBranch } from './components/Branch/UpdateBranch';
import TableSchedules from './components/Schedule/TableSchedules';
import { DetailSchedule } from './components/Schedule/DetailSchedule';
import { CreateSchedule } from './components/Schedule/CreateSchedule';
import { UpdateSchedule } from './components/Schedule/UpdateSchedule';
import TableBlocks from './components/Block/TableBlocks';
import { DetailBlock } from './components/Block/DetailBlock';
import { CreateBlock } from './components/Block/CreateBlock';
import { UpdateBlock } from './components/Block/UpdateBlock';
import UserProvider from './components/User/UserProvider';
import { Auth } from './components/User/Auth';
import { Login } from './components/User/Login';
import { Logout } from './components/User/Logout';
import { Signup } from './components/User/Signup';
import { Unauthorized } from './components/User/Unauthorized';
import TableUsers from './components/User/TableUsers';
import { WeekAgenda } from './components/Agenda/WeekAgenda';
import { Dashboard } from './components/Dashboard/Dashboard';
import { Reports } from './components/Report/Reports';

//nombres de los roles iguales a la tabla roles
const ADMIN = 'Administrador';
const MANAGER = 'Encargado';
const CLIENT = 'Cliente';


const rutas = createBrowserRouter([
  {
    element: <App />,
    children: [
      //rutas públicas
      { path: '/', element: <Home /> },
      { path: '/product', element: <CatalogProducts /> },
      { path: '/product/:id', element: <DetailProduct /> },
      { path: '/service', element: <CatalogServices /> },
      { path: '/service/:id', element: <DetailService /> },
      { path: '/user/login', element: <Login /> },
      { path: '/user/logout', element: <Logout /> },
      { path: '/user/create', element: <Signup /> },
      { path: '/unauthorized', element: <Unauthorized /> },
      //grupo 1 solo el administrador
      {
        path: '/',
        element: <Auth requiredRoles={[ADMIN]} />,
        children: [
          { path: '/product-table', element: <TableProducts /> },
          { path: '/product/create', element: <CreateProduct /> },
          { path: '/product/update/:id', element: <UpdateProduct /> },
          { path: '/service-table', element: <TableServices /> },
          { path: '/service/create', element: <CreateService /> },
          { path: '/service/update/:id', element: <UpdateService /> },
          { path: '/branch-table', element: <TableBranches /> },
          { path: '/branch/create', element: <CreateBranch /> },
          { path: '/branch/update/:id', element: <UpdateBranch /> },
          { path: '/branch/:id', element: <DetailBranch /> },
          { path: '/user-table', element: <TableUsers /> },
        ],
      },
      //grupo 2 administrador y encargado agenda horarios bloqueos y facturar
      {
        path: '/',
        element: <Auth requiredRoles={[ADMIN, MANAGER]} />,
        children: [
          { path: '/dashboard', element: <Dashboard /> },
          { path: '/report', element: <Reports /> },
          { path: '/agenda', element: <WeekAgenda /> },
          { path: '/schedule-table', element: <TableSchedules /> },
          { path: '/schedule/create', element: <CreateSchedule /> },
          { path: '/schedule/update/:id', element: <UpdateSchedule /> },
          { path: '/schedule/:id', element: <DetailSchedule /> },
          { path: '/block-table', element: <TableBlocks /> },
          { path: '/block/create', element: <CreateBlock /> },
          { path: '/block/update/:id', element: <UpdateBlock /> },
          { path: '/block/:id', element: <DetailBlock /> },
          { path: '/invoice/create', element: <CreateInvoice /> },
          { path: '/invoice/issue/:id', element: <CreateInvoice /> },
        ],
      },
      //grupo 3 encargado y cliente reservan
      {
        path: '/',
        element: <Auth requiredRoles={[MANAGER, CLIENT]} />,
        children: [{ path: '/appointment/create', element: <CreateAppointment /> }],
      },
      //grupo 4 los tres roles y la API filtra según el rol
      {
        path: '/',
        element: <Auth requiredRoles={[ADMIN, MANAGER, CLIENT]} />,
        children: [
          { path: '/appointment', element: <ListAppointments /> },
          { path: '/appointment/:id', element: <DetailAppointment /> },
          { path: '/invoice', element: <TableInvoices /> },
          { path: '/invoice/:id', element: <DetailInvoice /> },
        ],
      },
      { path: '*', element: <PageNotFound /> },
    ],
  },
]);
createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* el usuario se puede leer en toda la app */}
    <UserProvider>
      <RouterProvider router={rutas} />
    </UserProvider>
  </StrictMode>,
);
