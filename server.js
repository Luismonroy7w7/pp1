const express = require('express');
const cors = require('cors');
const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

const messages = [
    { from: "alumno.lgmonroy@gmail.com", subject: "Hola", body: "Mensaje de prueba" },
    { from: "otro@correo.com", subject: "Spam", body: "No se mostrará" }
];

app.get('/inbox', (req, res) => {
    res.json(messages);
});

app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
