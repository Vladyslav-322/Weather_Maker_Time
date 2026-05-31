const express = require('express');
const path = require('path');
const fs = require('fs');
const app = express();
const PORT = 3000;

const publicPath = path.join(__dirname, 'public');

// Проверяем наличие папки перед запуском
if (fs.existsSync(publicPath)) {
    console.log("✅ Папка public найдена!");
    console.log("Файлы внутри:", fs.readdirSync(publicPath));
} else {
    console.log("❌ ОШИБКА: Папка 'public' не найдена по пути:", publicPath);
}

app.use(express.static(publicPath));

app.listen(PORT, () => {
    console.log(`🚀 Сервер запущен: http://localhost:${PORT}`);
});