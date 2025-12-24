// UTILIDADES GENERALES
function showMessage(text, type = "success") {
    const message = document.getElementById("login-alert") ||
        document.getElementById("register-alert") ||
        document.getElementById("message");
    if (!message) return;
    message.textContent = text;
    message.className = `alert ${type}`;
    message.style.display = "block";
    setTimeout(() => message.style.display = "none", 3000);
}

function logout() {
    localStorage.removeItem("currentUser");
    window.location.href = "login.html";
}

// LOGIN
const loginForm = document.getElementById("login-form");
if (loginForm) {
    loginForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const username = document.getElementById("username").value.trim();
        const password = document.getElementById("password").value.trim();
        const users = JSON.parse(localStorage.getItem("users")) || {};
        if (users[username] && users[username] === password) {
            localStorage.setItem("currentUser", username);
            window.location.href = "home.html";
        } else {
            showMessage("Usuario o contraseña incorrectos", "error");
        }
    });
}
// REGISTRO
const registerForm = document.getElementById("register-form");
if (registerForm) {
    registerForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const username = document.getElementById("register-username").value.trim();
        const password = document.getElementById("register-password").value.trim();
        const confirm = document.getElementById("confirm-password").value.trim();

        if (password !== confirm) {
            showMessage("Las contraseñas no coinciden", "error");
            return;
        }

        const users = JSON.parse(localStorage.getItem("users")) || {};
        if (users[username]) {
            showMessage("Ese usuario ya existe", "error");
            return;
        }

        users[username] = password;
        localStorage.setItem("users", JSON.stringify(users));
        window.location.href = "login.html";
    });
}


// STUDENTS POR USUARIO
function getStudents() {
    const user = localStorage.getItem("currentUser");
    if (!user) return [];
    return JSON.parse(localStorage.getItem(`students_${user}`)) || [];
}

function saveStudents() {
    const user = localStorage.getItem("currentUser");
    if (!user) return;
    localStorage.setItem(`students_${user}`, JSON.stringify(window.students));


    window.students = getStudents();
}
// VER / OCULTAR PASSWORD
function togglePassword(btn) {
    const input = btn.parentElement.querySelector("input");
    input.type = input.type === "password" ? "text" : "password";
}


//  STUDENTS - CRUD

let students = JSON.parse(localStorage.getItem("students")) || [];

const tableBody = document.getElementById("studentsTableBody");
const totalAlumnos = document.getElementById("totalAlumnos");
const totalRiesgo = document.getElementById("totalRiesgo");
const promedioFaltas = document.getElementById("promedioFaltas");

function saveStudents() {
    localStorage.setItem("students", JSON.stringify(students));
    localStorage.setItem("riskStudents", JSON.stringify(
        students.filter(s => s.promedio < 6 || s.faltas >= 10)
    ));
}

function renderStudents() {
    if (!tableBody) return;

    tableBody.innerHTML = "";

    let totalFaltas = 0;
    let totalRiesgoCount = 0;

    students.forEach((s, index) => {
        const promedio = Number(s.promedio) || 0;
        const faltas = Number(s.faltas) || 0;
        const observaciones = Number(s.observacionesAcademicas) || 0;

        const riesgo = calcularRiesgo(promedio, faltas, observaciones, s.reprobadas);

        if (riesgo.clase !== "risk-none") totalRiesgoCount++;

        totalFaltas += faltas;

        const tr = document.createElement("tr");
        tr.innerHTML = `
        <td>${s.matricula}</td>
        <td>${s.nombre}</td>
        <td>${s.email || ""}</td>
        <td onclick="editInline(${index}, 'faltas')">${faltas}</td>
        <td onclick="editInline(${index}, 'reprobadas')">${s.reprobadas}</td>
        <td onclick="editInline(${index}, 'promedio')">${promedio}</td>


        
       <td class="semaforo-cell ${riesgo.clase}">
    <span class="dot"></span>
    <span class="risk-text">${riesgo.texto}</span>
</td>

        <td>
            <button onclick="viewStudent(${index})">👁️</button>
            <button onclick="editStudent(${index})">✏️</button>
            <button onclick="deleteStudent(${index})">🗑️</button>
        </td>
    `;
        tableBody.appendChild(tr);
    });



    if (totalAlumnos) totalAlumnos.textContent = students.length;
    if (totalRiesgo) totalRiesgo.textContent = totalRiesgoCount;
    if (promedioFaltas) {
        promedioFaltas.textContent = students.length
            ? (totalFaltas / students.length).toFixed(1)
            : "0";
    }

    saveStudents();
}

renderStudents();

function renderRiskPreview() {
    const list = document.getElementById('riskPreviewList');
    if (!list) return;

    const students = JSON.parse(localStorage.getItem('students')) || [];

    const studentsWithRisk = students.map(student => {
        const promedio = (
            (student.unidad1 || 0) +
            (student.unidad2 || 0) +
            (student.unidad3 || 0)
        ) / 3;

        let riskScore = 0;

        if (promedio < 6) riskScore += 2;
        if ((student.faltas || 0) > 3) riskScore += 2;
        if ((student.observaciones || 0) > 3) riskScore += 2;

        return {
            ...student,
            promedio,
            riskScore
        };
    });

    const topRisk = studentsWithRisk
        .sort((a, b) => b.riskScore - a.riskScore)
        .slice(0, 3);

    list.innerHTML = '';

    if (topRisk.length === 0) {
        list.innerHTML = '<li>No hay alumnos en riesgo.</li>';
        return;
    }

    topRisk.forEach(student => {
        const li = document.createElement('li');
        li.classList.add('risk-item');

        let color = 'green';

        if (student.riskScore >= 4) color = 'red';
        else if (student.riskScore >= 3) color = 'orange';
        else if (student.riskScore >= 2) color = 'yellow';

        li.classList.add(color);

        li.textContent = `${student.nombre} | Prom: ${student.promedio.toFixed(1)} | Faltas: ${student.faltas || 0} | Obs: ${student.observaciones || 0}`;

        list.appendChild(li);
    });
}







//  AGREGAR / EDITAR

const addForm = document.getElementById("addStudentForm");

if (addForm) {
    addForm.addEventListener("submit", (e) => {
        e.preventDefault();

        const id = document.getElementById("editStudentId").value;
        const name = document.getElementById("studentName").value;
        const matricula = document.getElementById("studentMatricula").value;
        const email = document.getElementById("studentEmail").value;
        const phone = document.getElementById("studentPhone").value;

        const studentData = {
            nombre: name,
            matricula,
            email,
            phone,
            faltas: 0,
            reprobadas: 0,
            promedio: 10,
            historial: [],
            observaciones: []
        };

        if (id === "") {
            students.push(studentData);
            showMessage("Alumno agregado");
        } else {
            students[id] = { ...students[id], ...studentData };
            showMessage("Alumno actualizado");
        }

        addForm.reset();
        document.getElementById("studentForm").style.display = "none";
        renderStudents();
    });
}

//  FUNCIONES DE UI

function showAddStudentForm() {
    document.getElementById("studentForm").style.display = "block";
    document.getElementById("formTitle").textContent = "Agregar Nuevo Alumno";
    document.getElementById("editStudentId").value = "";
}

function hideStudentForm() {
    document.getElementById("studentForm").style.display = "none";
}

function editStudent(index) {
    const s = students[index];
    document.getElementById("studentForm").style.display = "block";

    document.getElementById("formTitle").textContent = "Editar Alumno";
    document.getElementById("editStudentId").value = index;
    document.getElementById("studentName").value = s.nombre;
    document.getElementById("studentMatricula").value = s.matricula;
    document.getElementById("studentEmail").value = s.email;
    document.getElementById("studentPhone").value = s.phone;
}

function deleteStudent(index) {
    if (!confirm("¿Seguro de eliminar este alumno?")) return;
    students.splice(index, 1);
    renderStudents();
}

//  VER DETALLE

function viewStudent(index) {
    localStorage.setItem("currentStudentId", index);
    window.location.href = "student-detail.html";
}

function goToStudents() {
    window.location.href = "students.html";
}

function goToStudentsAndEdit(id) {
    window.location.href = "students.html#edit=" + id;
}


function goToHome() {
    window.location.href = "home.html";
}

//  STUDENT DETAIL PAGE

if (document.getElementById("student-detail-page")) {
    const id = localStorage.getItem("currentStudentId");
    const s = students[id];

    if (s) {
        document.getElementById("detailName").textContent = s.nombre;
        document.getElementById("detailMatricula").textContent = s.matricula;
        document.getElementById("detailEmail").textContent = s.email || "-";
        document.getElementById("detailPhone").textContent = s.phone || "-";

        document.getElementById("statFaltas").textContent = s.faltas;
        document.getElementById("statReprobadas").textContent = s.reprobadas;
        document.getElementById("statPromedio").textContent = s.promedio;

        document.getElementById("statRisk").textContent =
            (s.promedio < 6 || s.faltas >= 10) ? "ALTO" : "NORMAL";

        renderHistorial(s);
        renderObservaciones(s);
    }
}

//  HISTORIAL

function renderHistorial(s) {
    const body = document.getElementById("academicRecordsBody");
    if (!body) return;

    body.innerHTML = "";

    s.historial.forEach((r, i) => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${r.fecha}</td>
            <td>${r.materia}</td>
            <td>${r.calificacion}</td>
            <td>${r.parcial}</td>
            <td>${r.nota}</td>
            <td><button onclick="deleteRecord(${i})">🗑️</button></td>
        `;
        body.appendChild(tr);
    });
}

//  OBSERVACIONES

function renderObservaciones(s) {
    const body = document.getElementById("observationsBody");
    if (!body) return;

    body.innerHTML = "";

    s.observaciones.forEach((o, i) => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${o.fecha}</td>
            <td>${o.tipo}</td>
            <td>${o.texto}</td>
            <td><button onclick="deleteObservation(${i})">🗑️</button></td>
        `;
        body.appendChild(tr);
    });
}


//  MODALES

function openModal(id) {
    document.getElementById(id).style.display = "block";
}

function closeModal(id) {
    document.getElementById(id).style.display = "none";
}

//  AGREGAR CALIFICACIÓN

const addRecordForm = document.getElementById("addAcademicRecordForm");

if (addRecordForm) {
    addRecordForm.addEventListener("submit", (e) => {
        e.preventDefault();

        const id = localStorage.getItem("currentStudentId");
        const s = students[id];

        const materia = document.getElementById("recordMateria").value;
        const calificacion = parseFloat(document.getElementById("recordCalificacion").value);
        const parcial = document.getElementById("recordParcial").value;
        const nota = document.getElementById("recordObservaciones").value;

        s.historial.push({
            fecha: new Date().toLocaleDateString(),
            materia,
            calificacion,
            parcial,
            nota
        });

        calcularPromedio(s);
        saveStudents();
        renderHistorial(s);
        closeModal("addGradeModal");
        addRecordForm.reset();
    });
}

function calcularPromedio(s) {
    const total = s.historial.reduce((acc, r) => acc + r.calificacion, 0);
    s.promedio = s.historial.length ? (total / s.historial.length).toFixed(1) : 10;
}



//  OBSERVACIONES FORM


const addObsForm = document.getElementById("addObservationForm");

if (addObsForm) {
    addObsForm.addEventListener("submit", (e) => {
        e.preventDefault();

        const id = localStorage.getItem("currentStudentId");
        const s = students[id];

        const tipo = document.getElementById("observationTipo").value;
        const texto = document.getElementById("observationText").value;

        s.observaciones.push({
            fecha: new Date().toLocaleDateString(),
            tipo,
            texto
        });

        saveStudents();
        renderObservaciones(s);
        closeModal("addObservationModal");
        addObsForm.reset();
    });
}

//  FALTAS


function handleRegisterAbsence(e) {
    e.preventDefault();

    const id = localStorage.getItem("currentStudentId");
    const s = students[id];

    const count = parseInt(document.getElementById("absenceCount").value) || 1;
    s.faltas += count;

    saveStudents();
    document.getElementById("statFaltas").textContent = s.faltas;
    closeModal("registerAbsenceModal");
}

function removeAbsence(id, count) {
    const s = students[id];
    s.faltas = Math.max(0, s.faltas - count);
    saveStudents();
    document.getElementById("statFaltas").textContent = s.faltas;
}

//  EDITAR  (FALTAS/REPROBADAS)

function editInline(index, field) {
    const value = prompt(`Nuevo valor para ${field}:`);
    if (value === null) return;
    students[index][field] = parseInt(value) || 0;
    renderStudents();
}

// HOME - DATOS RÁPIDOS

function renderHomeStats() {
    const totalBox = document.getElementById("homeTotalAlumnos");
    if (!totalBox) return;

    const students = JSON.parse(localStorage.getItem("students")) || [];

    const total = students.length;

    const alumnosEnRiesgo = students.filter(esAlumnoEnRiesgo);

    const promedioGeneral =
        total === 0
            ? 0
            : students.reduce((sum, s) => sum + Number(s.promedio || 0), 0) / total;

    const totalFaltas = students.reduce(
        (sum, s) => sum + Number(s.faltas || 0),
        0
    );

    totalBox.textContent = total;
    document.getElementById("homeAlumnosRiesgo").textContent = alumnosEnRiesgo.length;
    document.getElementById("homePromedioGeneral").textContent = promedioGeneral.toFixed(2);
    document.getElementById("homeTotalFaltas").textContent = totalFaltas;

    const listaPreview = document.getElementById("riskPreviewList");

    if (listaPreview) {
        listaPreview.innerHTML = "";

        alumnosEnRiesgo.slice(0, 3).forEach(s => {
            const li = document.createElement("li");

            const riesgo = calcularRiesgo(
                s.promedio,
                s.faltas,
                (s.observaciones?.length || 0),
                s.reprobadas
            );

            li.classList.add("risk-item", riesgo.clase);

            li.innerHTML = `
        <span class="dot"></span>
        ${s.nombre} (${Number(s.promedio || 0).toFixed(1)})
    `;

            listaPreview.appendChild(li);
        });


        if (alumnosEnRiesgo.length === 0) {
            listaPreview.innerHTML = "<li>No hay alumnos en riesgo</li>";
        }
    }
}
renderHomeStats();


function calcularRiesgo(promedio, faltas, observaciones, reprobadas) {
    promedio = Number(promedio) || 0;
    faltas = Number(faltas) || 0;
    observaciones = Number(observaciones) || 0;
    reprobadas = Number(reprobadas) || 0;

    // 🔴 CRÍTICO
   if (reprobadas >= 2 || faltas > 3 || observaciones > 3 || promedio < 6) {
        return { texto: "Crítico", clase: "risk-critical" };
    }

    // 🟠 ALTO
     if (reprobadas === 1 || faltas === 3 || observaciones === 3) {
        return { texto: "Alto", clase: "risk-high" };
    }

    // 🟡 MODERADO
    if (faltas === 2 || observaciones === 2) {
        return { texto: "Moderado", clase: "risk-moderate" };
    }

    // 🟢 NORMAL
    return { texto: "Normal", clase: "risk-none" };
}

function esAlumnoEnRiesgo(s) {
    const promedio = Number(s.promedio) || 0;
    const faltas = Number(s.faltas) || 0;
    const observaciones = Number(s.observaciones?.length || 0);
    const reprobadas = Number(s.reprobadas || 0);

    return (
        promedio < 6 ||
        faltas > 3 ||
        observaciones > 3 ||
        reprobadas >= 2
    );
}

document.addEventListener("DOMContentLoaded", () => {

    const tableBody = document.getElementById("allRiskStudentsTableBody");

    if (!tableBody) return;

    const students = JSON.parse(localStorage.getItem("students")) || [];

    tableBody.innerHTML = "";

    if (students.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center">No hay alumnos registrados</td>
            </tr>
        `;
        return;
    }

    const riesgo = students.filter(s => {
        const promedio = parseFloat(s.promedio) || 0;
        const reprobadas = parseInt(s.reprobadas) || 0;

        return promedio < 6 || reprobadas > 0;
    });

    if (riesgo.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center">No hay alumnos en riesgo</td>
            </tr>
        `;
        return;
    }

    riesgo.forEach(s => {
        let nivel = "🟢 Bajo";
        let accion = "Seguimiento normal";

        if (s.promedio < 6 && s.promedio >= 5) {
            nivel = "🟡 Medio";
            accion = "Revisión académica";
        } else if (s.promedio < 5) {
            nivel = "🔴 Alto";
            accion = "Canalización urgente";
        }

        const row = document.createElement("tr");
        row.innerHTML = `
            <td>${s.matricula}</td>
            <td>${s.nombre}</td>
            <td>${s.promedio}</td>
            <td>${s.reprobadas}</td>
            <td>${nivel} - ${accion}</td>
        `;
        tableBody.appendChild(row);
    });

});
//  HOME - EVENTOS

document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("addHomeEventForm");
    const list = document.getElementById("homeEventList");

    if (!form || !list) return;

    let events = JSON.parse(localStorage.getItem("events")) || [];


    function renderHomeEvents() {
        list.innerHTML = "";
        if (events.length === 0) {
            list.innerHTML = "<li>No hay eventos.</li>";
            return;
        }
        events.forEach(e => {
            const li = document.createElement("li");

            const d = new Date(e.date);
            const fecha = isNaN(d) ? "" : d.toLocaleString();

            li.textContent = `${e.text || ""} ${fecha ? "(" + fecha + ")" : ""}`;
            list.appendChild(li);
        });

    }

    renderHomeEvents();

    form.addEventListener("submit", (e) => {
        e.preventDefault();

        const date = document.getElementById("eventDate").value;
        const text = document.getElementById("eventText").value;


        events.push({ date, text });
        localStorage.setItem("events", JSON.stringify(events));


        renderHomeEvents();
        form.reset();
    });
});

// Todo lo de excel
document.addEventListener("DOMContentLoaded", () => {


    // Elementos del HTML
    const importInput = document.getElementById("importExcel");
    const btnImport = document.getElementById("btnImportExcel");
    const btnExport = document.getElementById("btnExportExcel");

    window.students = getStudents();

    // BOTÓN IMPORTAR EXCEL
    if (btnImport && importInput) {
        btnImport.addEventListener("click", () => importInput.click());
    }

    if (importInput) {
        importInput.addEventListener("change", (e) => {
            const file = e.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = (evt) => {
                const data = new Uint8Array(evt.target.result);
                const workbook = XLSX.read(data, { type: 'array' });
                const sheetName = workbook.SheetNames[0];
                const sheet = workbook.Sheets[sheetName];
                const json = XLSX.utils.sheet_to_json(sheet, { header: 1 });

                let added = 0;
                json.slice(1).forEach(row => {
                    const nombreRaw = row[0];
                    if (!nombreRaw) return;
                    const nombre = nombreRaw.trim();
                    const faltas = parseInt(row[1]) || 0;

                    const exists = students.some(s => s.nombre && s.nombre.toLowerCase() === nombre.toLowerCase());

                    if (!exists) {
                        students.push({
                            nombre,
                            faltas,
                            reprobadas: 0,
                            promedio: 0,
                            historial: [],
                            observaciones: []
                        });
                        added++;
                    }
                });

                saveStudents();
                renderStudents();
                showMessage(`${added} alumnos importados desde Excel`);
            };
            reader.readAsArrayBuffer(file);
        });
    }

    // BOTÓN EXPORTAR EXCEL
    if (btnExport) {
        btnExport.addEventListener("click", () => {
            const data = [["Nombre", "Faltas"]];
            students.forEach(s => {
                if (s.nombre) data.push([s.nombre, s.faltas]);
            });

            const ws = XLSX.utils.aoa_to_sheet(data);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "Alumnos");
            XLSX.writeFile(wb, "alumnos.xlsx");
        });
    }
});

// IMPORTAR DESDE GOOGLE SHEETS
const googleSheetURL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vQ2WEVeHC7Y2DCNyOQdo16zoxsVCqGJU0HLbOFYfo5P2MG2AyS9AB9q4z5EX715zFvZHX2_7wdxsNzS/pub?output=csv";

async function importarDesdeGoogleSheet() {
    try {
        const response = await fetch(googleSheetURL);
        const csvText = await response.text();

        const rows = csvText.split("\n").map(r => r.split(","));
        let added = 0;
        let updated = 0;

        rows.slice(1).forEach(row => {
            const nombre = row[0]?.trim();
            const faltas = parseInt(row[1]) || 0;
            const reprobadas = parseInt(row[2]) || 0;
            const matricula = row[3]?.trim() || "";
            const email = row[4]?.trim() || "";
            const phone = row[5]?.trim() || "";

            if (!nombre) return;

            if (!window.students) window.students = [];

            const studentIndex = students.findIndex(s => s.matricula === matricula || s.nombre.toLowerCase() === nombre.toLowerCase());

            if (studentIndex !== -1) {
                students[studentIndex] = {
                    ...students[studentIndex],
                    nombre,
                    faltas,
                    reprobadas,
                    email,
                    phone
                };
                updated++;
            } else {
                students.push({
                    nombre,
                    faltas,
                    reprobadas,
                    promedio: 10,
                    matricula,
                    email,
                    phone,
                    historial: [],
                    observaciones: []
                });
                added++;
            }
        });

        saveStudents();
        renderStudents();
        showMessage(`${added} alumnos agregados, ${updated} alumnos actualizados desde Google Sheets`);
    } catch (err) {
        console.error(err);
        showMessage("Error al importar desde Google Sheets", "error");
    }
}


function deleteObservation(obsIndex) {
    const id = localStorage.getItem("currentStudentId");
    if (id === null) return;

    if (!students[id] || !students[id].observaciones) return;

    students[id].observaciones.splice(obsIndex, 1);
    saveStudents();
    renderObservaciones(students[id]);
}


function deleteRecord(recordIndex) {
    const id = localStorage.getItem("currentStudentId");
    if (id === null) return;

    if (!students[id] || !students[id].historial) return;

    students[id].historial.splice(recordIndex, 1);
    saveStudents();
    renderHistorial(students[id]);
}


function saveStudents() {
    localStorage.setItem("students", JSON.stringify(students));
}

document.addEventListener("DOMContentLoaded", () => {
    if (!window.location.hash.includes("edit=")) return;

    const id = window.location.hash.split("edit=")[1];
    if (id === null) return;

    const index = parseInt(id);

    if (!isNaN(index)) {
        setTimeout(() => {
            editStudent(index);
        }, 300);
    }
});

// Hacer editable el promedio
function makeCellEditable(td, studentIndex, field) {
    const currentValue = td.textContent;
    td.innerHTML = `<input type="number" min="0" max="10" step="0.1" value="${currentValue}" />`;
    const input = td.querySelector("input");
    input.focus();

    input.addEventListener("blur", () => {
        const newValue = parseFloat(input.value) || 0;
        td.textContent = newValue.toFixed(1); // actualizar visualmente

        // Actualizar el estudiante en localStorage
        const students = JSON.parse(localStorage.getItem("students")) || [];
        students[studentIndex][field] = newValue;
        localStorage.setItem("students", JSON.stringify(students));

        updateStats(); // recalcular estadísticas si tienes función
    });

    // Opcional: guardar al presionar Enter
    input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            input.blur();
        }
    });
}

// Aplicar a todas las filas de la tabla después de renderizar
function enableEditableCells() {
    const tableBody = document.getElementById("studentsTableBody");
    const students = JSON.parse(localStorage.getItem("students")) || [];

    tableBody.querySelectorAll("tr").forEach((tr, index) => {
        // Promedio editable
        const promedioCell = tr.cells[5]; // columna Promedio (índice 5)
        promedioCell.addEventListener("click", () => {
            makeCellEditable(promedioCell, index, "promedio");
        });

        // También puedes hacer Faltas editable (columna 3)
        const faltasCell = tr.cells[3];
        faltasCell.addEventListener("click", () => {
            makeCellEditable(faltasCell, index, "faltas");
        });

        // Reprobadas editable (columna 4)
        const reprobadasCell = tr.cells[4];
        reprobadasCell.addEventListener("click", () => {
            makeCellEditable(reprobadasCell, index, "reprobadas");
        });
    });
}

// Llamar después de renderizar la tabla
document.addEventListener("DOMContentLoaded", () => {
    renderStudents();  // función correcta
    enableEditableCells(); // hace clic para editar
});

