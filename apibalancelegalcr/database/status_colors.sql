-- colores más suaves para los estados de la reserva
-- se usan en toda la app porque React los lee de la BD
USE service_agenda;
UPDATE appointment_statuses SET color_hex = '#D9A033' WHERE id = 1; -- Pendiente
UPDATE appointment_statuses SET color_hex = '#3F74B5' WHERE id = 2; -- Confirmada
UPDATE appointment_statuses SET color_hex = '#8A6FD1' WHERE id = 3; -- Reprogramada
UPDATE appointment_statuses SET color_hex = '#3F9A6B' WHERE id = 4; -- Completada
UPDATE appointment_statuses SET color_hex = '#C7584F' WHERE id = 5; -- Cancelada
UPDATE appointment_statuses SET color_hex = '#7D8796' WHERE id = 6; -- No asistió
UPDATE appointment_statuses SET color_hex = '#12A3B5' WHERE id = 7; -- En proceso
