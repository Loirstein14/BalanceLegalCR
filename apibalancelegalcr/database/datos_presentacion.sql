-- Datos de presentación para la defensa y para subir al hosting
-- cambia correos de prueba, contraseñas, teléfonos y cédulas
-- y deja el horario de la Oficina Central para diciembre y enero
-- se puede correr más de una vez sin dañar nada
USE service_agenda;
SET NAMES utf8mb4;
-- Workbench trae el modo seguro que no deja UPDATE sin llave en el WHERE
-- se apaga solo mientras corre este script
SET SQL_SAFE_UPDATES = 0;

-- contraseñas por rol guardadas con password_hash de PHP
-- Administrador  Admin2026*Balance
-- Encargado      Encargado2026*Balance
-- Cliente        Cliente2026*Balance
UPDATE users SET password_hash = '$2y$10$YPmKyRymTkKHYaDAT3cYkOcwN6L8xwOolWwT1.dC1Z1WumaB.pkCi' WHERE role_id = 3;
UPDATE users SET password_hash = '$2y$10$0EG2JVCVqS88non3W6Zztu7D3PEX3LiXcBUZ2tkJ.LqlBqPDKiBea' WHERE role_id = 2;
UPDATE users SET password_hash = '$2y$10$z8qZsrOl1Y2lSpbj.gKjj.udMS3H90WD1NvWZp/DNka9lCWHtR2tq' WHERE role_id = 1;

-- personal del bufete con el dominio del negocio
UPDATE users SET email = 'achavarria@balancelegal.co.cr', id_number = '1-1024-0587', phone = '8846-2310' WHERE email = 'admin@balancelegal.test';
UPDATE users SET email = 'aperez@balancelegal.co.cr', id_number = '1-1187-0942', phone = '8721-4506' WHERE email = 'manager@balancelegal.test';
UPDATE users SET email = 'mrojas@balancelegal.co.cr', id_number = '4-0215-0733', phone = '8390-1174' WHERE email = 'heredia.manager@balancelegal.test';
UPDATE users SET email = 'dmora@balancelegal.co.cr', id_number = '1-1302-0418', phone = '8654-9821' WHERE email = 'sanjose.manager@balancelegal.test';
UPDATE users SET email = 'vcampos@balancelegal.co.cr', id_number = '3-0498-0261', phone = '8517-3348' WHERE email = 'valeria.campos@balancelegal.test';
UPDATE users SET email = 'aquiros@balancelegal.co.cr', id_number = '1-1456-0890', phone = '8932-6057' WHERE email = 'andres.quiros@balancelegal.test';
UPDATE users SET email = 'sbrenes@balancelegal.co.cr', id_number = '2-0781-0315', phone = '8478-2269' WHERE email = 'sofia.brenes@balancelegal.test';

-- clientes con un dominio inventado para que no le llegue correo a nadie real
UPDATE users SET email = 'carlos.jimenez@balancelegalcr.com', id_number = '2-0634-0219', phone = '8701-5532' WHERE email = 'carlos.jimenez@cliente.test';
UPDATE users SET email = 'maria.araya@balancelegalcr.com', id_number = '2-0712-0486', phone = '8825-0917' WHERE email = 'maria.araya@cliente.test';
UPDATE users SET email = 'jose.vargas@balancelegalcr.com', id_number = '1-1520-0374', phone = '8364-7781' WHERE email = 'jose.vargas@cliente.test';
UPDATE users SET email = 'ana.hernandez@balancelegalcr.com', id_number = '4-0256-0698', phone = '8619-4425' WHERE email = 'ana.hernandez@cliente.test';
UPDATE users SET email = 'esteban.salazar@balancelegalcr.com', id_number = '2-0805-0143', phone = '8957-3016' WHERE email = 'esteban.salazar@cliente.test';

-- por si quedó algún otro usuario de prueba
UPDATE users SET email = REPLACE(email, '@balancelegal.test', '@balancelegal.co.cr') WHERE email LIKE '%@balancelegal.test';
UPDATE users SET email = REPLACE(email, '@cliente.test', '@balancelegalcr.com') WHERE email LIKE '%@cliente.test';

-- correos y teléfonos de las sucursales
UPDATE branches SET email = 'central@balancelegal.co.cr', phone = '2430-1580' WHERE email = 'central@balancelegal.test';
UPDATE branches SET email = 'heredia@balancelegal.co.cr', phone = '2260-4471' WHERE email = 'heredia@balancelegal.test';
UPDATE branches SET email = 'sanjose@balancelegal.co.cr', phone = '2222-9036' WHERE email = 'sanjose@balancelegal.test';
UPDATE branches SET email = 'cartago@balancelegal.co.cr', phone = '2551-7814' WHERE email = 'cartago@balancelegal.test';

-- horario de la Oficina Central de lunes a viernes de 8:00 a 17:00
-- del 1 de diciembre de 2026 al 31 de enero de 2027
-- sin el 25 de diciembre ni el 1 de enero que son feriados
DELETE FROM branch_schedules
WHERE branch_id = (SELECT id FROM (SELECT id FROM branches WHERE name = 'Oficina Central') b)
  AND schedule_date BETWEEN '2026-12-01' AND '2027-01-31';

INSERT INTO branch_schedules (branch_id, schedule_date, start_time, end_time)
WITH RECURSIVE dias AS (
  SELECT DATE('2026-12-01') AS dia
  UNION ALL
  SELECT dia + INTERVAL 1 DAY FROM dias WHERE dia < '2027-01-31'
)
SELECT (SELECT id FROM branches WHERE name = 'Oficina Central'), dia, '08:00:00', '17:00:00'
FROM dias
-- DAYOFWEEK da 1 domingo y 7 sábado
WHERE DAYOFWEEK(dia) BETWEEN 2 AND 6
  AND dia NOT IN ('2026-12-25', '2027-01-01');

-- se vuelve a encender el modo seguro
SET SQL_SAFE_UPDATES = 1;

-- revisión rápida
SELECT u.email, r.name AS rol FROM users u JOIN roles r ON r.id = u.role_id ORDER BY u.role_id DESC, u.id;
SELECT COUNT(*) AS dias_con_horario, MIN(schedule_date) AS desde, MAX(schedule_date) AS hasta
FROM branch_schedules WHERE branch_id = (SELECT id FROM branches WHERE name = 'Oficina Central');
