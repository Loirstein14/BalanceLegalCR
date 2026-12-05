-- cambios de la base de datos para el avance final
-- se ejecuta una sola vez después de schema.sql y los seed de los avances
USE service_agenda;

-- datos del usuario que pide el enunciado
ALTER TABLE users
  ADD COLUMN address    VARCHAR(255) NULL AFTER phone,
  ADD COLUMN birth_date DATE         NULL AFTER address;

-- estado para cuando el encargado está atendiendo la cita
INSERT INTO appointment_statuses (id, code, name, color_hex) VALUES
  (7, 'in_progress', 'En proceso', '#0891B2');

-- campos de pago reservados para una versión futura
-- la aplicación todavía no los usa
ALTER TABLE invoices
  ADD COLUMN payment_method  VARCHAR(20)   NULL AFTER total,
  ADD COLUMN amount_received DECIMAL(12,2) NULL AFTER payment_method,
  ADD COLUMN change_due      DECIMAL(12,2) NULL AFTER amount_received;

-- dirección y fecha de nacimiento de los usuarios de prueba
UPDATE users SET address = 'El Rodeo de San Isidro, Alajuela, 300 m este de la iglesia', birth_date = '1985-03-14' WHERE id = 1;
UPDATE users SET address = 'San Isidro de Alajuela, residencial Los Robles, casa 12', birth_date = '1990-07-22' WHERE id = 2;
UPDATE users SET address = 'Santo Domingo de Heredia, 200 m norte del parque', birth_date = '1988-11-05' WHERE id = 3;
UPDATE users SET address = 'San José, Barrio Escalante, calle 33, edificio Vista Azul', birth_date = '1987-01-30' WHERE id = 4;
UPDATE users SET address = 'Alajuela centro, 150 m sur del Mercado Central', birth_date = '1992-04-18' WHERE id = 5;
UPDATE users SET address = 'Barva de Heredia, frente a la plaza de deportes', birth_date = '1995-09-02' WHERE id = 6;
UPDATE users SET address = 'Curridabat, urbanización José María Zeledón, casa 4B', birth_date = '1983-12-11' WHERE id = 7;
UPDATE users SET address = 'Grecia centro, 100 m oeste de la iglesia de metal', birth_date = '1998-06-25' WHERE id = 8;
UPDATE users SET address = 'Paraíso de Cartago, 50 m norte de la escuela', birth_date = '1979-02-08' WHERE id = 9;
UPDATE users SET address = 'Tres Ríos, La Unión de Cartago, condominio El Sol', birth_date = '1991-10-14' WHERE id = 10;
UPDATE users SET address = 'Escazú centro, 200 m sur de la municipalidad', birth_date = '1989-05-27' WHERE id = 11;
UPDATE users SET address = 'San Pablo de Heredia, residencial Las Flores, casa 21', birth_date = '1993-08-19' WHERE id = 12;
