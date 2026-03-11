@echo off
chcp 65001 >nul
echo.
echo ╔══════════════════════════════════════════════╗
echo ║    СОЗДАНИЕ ПРОЕКТА ЖК "ТУРАН"              ║
echo ╚══════════════════════════════════════════════╝
echo.

echo [1] Создаю структуру папок...
mkdir middleware 2>nul
mkdir controllers 2>nul
mkdir routes 2>nul
mkdir utils 2>nul
mkdir models 2>nul
mkdir public 2>nul
mkdir public\css 2>nul
mkdir public\js 2>nul
mkdir public\assets 2>nul
mkdir logs 2>nul
mkdir backup 2>nul
mkdir scripts 2>nul

echo [2] Создаю файлы...
type nul > server-fixed.js
type nul > middleware\auth.js
type nul > middleware\validation.js
type nul > controllers\authController.js
type nul > controllers\apartmentController.js
type nul > controllers\applicationController.js
type nul > routes\auth.js
type nul > routes\apartments.js
type nul > routes\applications.js
type nul > utils\jwt.js
type nul > models\index.js
type nul > models\User.js
type nul > models\Apartment.js
type nul > models\Application.js
type nul > public\index.html
type nul > public\admin.html
type nul > public\admin-dashboard.html
type nul > public\css\style.css
type nul > public\css\admin.css
type nul > public\js\app.js
type nul > public\js\admin.js
type nul > public\js\auth.js
type nul > .env
type nul > .gitignore
type nul > scripts\seed.js

echo [3] Создаю package.json...
echo {
echo   "name": "zhk-turan-auth",
echo   "version": "1.0.0",
echo   "description": "ЖК Туран с системой аутентификации",
echo   "main": "server-fixed.js",
echo   "scripts": {
echo     "start": "node server-fixed.js",
echo     "dev": "nodemon server-fixed.js",
echo     "seed": "node scripts/seed.js",
echo     "backup": "node scripts/backup.js"
echo   },
echo   "dependencies": {
echo     "express": "^4.18.2",
echo     "sqlite3": "^5.1.6",
echo     "sequelize": "^6.32.1",
echo     "bcryptjs": "^2.4.3",
echo     "jsonwebtoken": "^9.0.2",
echo     "express-session": "^1.17.3",
echo     "connect-session-sequelize": "^7.1.7",
echo     "cors": "^2.8.5",
echo     "dotenv": "^16.0.3",
echo     "express-validator": "^6.15.0"
echo   },
echo   "devDependencies": {
echo     "nodemon": "^3.0.1"
echo   }
echo } > package.json

echo [4] Готово! Создано 25 файлов и 10 папок.
echo.
echo Теперь выполните:
echo 1. npm install
echo 2. Скопируйте код из ответа в соответствующие файлы
echo 3. node scripts/seed.js
echo 4. node server-fixed.js
echo.
pause