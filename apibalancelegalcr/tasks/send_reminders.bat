@echo off
rem tarea programada de recordatorios de Balance Legal CR
rem el Programador de tareas de Windows ejecuta este archivo
cd /d "%~dp0"
if not exist logs mkdir logs
rem xdebug apagado para que no llene el log de avisos
"C:\xampp\php\php.exe" -d xdebug.mode=off send_reminders.php >> logs\reminders.log 2>&1
