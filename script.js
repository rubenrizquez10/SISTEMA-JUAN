// Clase para gestionar el cronograma de actividades
class CronogramaManager {
    constructor() {
        this.activities = this.loadActivities();
        this.initializeEventListeners();
        this.setCurrentDate();
        this.generateWeeklyActivities();
    }

    // Cargar actividades desde localStorage
    loadActivities() {
        const saved = localStorage.getItem('cronograma-activities');
        return saved ? JSON.parse(saved) : {};
    }

    // Guardar actividades en localStorage
    saveActivities() {
        localStorage.setItem('cronograma-activities', JSON.stringify(this.activities));
    }

    // Inicializar event listeners
    initializeEventListeners() {
        // Botón agregar actividad
        document.getElementById('addActivityBtn').addEventListener('click', () => {
            this.openActivityModal();
        });

        // Botón ver reporte
        document.getElementById('viewReportBtn').addEventListener('click', () => {
            this.generateReport();
            this.openModal('reportModal');
        });

        // Formulario de actividad
        document.getElementById('activityForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addActivity();
        });

        // Botón cancelar
        document.getElementById('cancelBtn').addEventListener('click', () => {
            this.closeModal('activityModal');
        });

        // Cerrar modales
        document.querySelectorAll('.close').forEach(closeBtn => {
            closeBtn.addEventListener('click', (e) => {
                const modal = e.target.closest('.modal');
                this.closeModal(modal.id);
            });
        });

        // Cerrar modal al hacer clic fuera
        window.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                this.closeModal(e.target.id);
            }
        });

        // Selector de fecha
        document.getElementById('selectedDate').addEventListener('change', (e) => {
            this.filterActivitiesByDate(e.target.value);
        });
    }

    // Establecer fecha actual
    setCurrentDate() {
        const today = new Date();
        const dateInput = document.getElementById('selectedDate');
        dateInput.value = today.toISOString().split('T')[0];
    }

    // Generar actividades semanales predefinidas
    generateWeeklyActivities() {
        const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
        
        days.forEach(day => {
            if (!this.activities[day]) {
                this.activities[day] = [];
            }
        });

        // Actividades predefinidas para el lunes
        const mondayActivities = [
            'Limpieza de Salón Simón Bolívar',
            'Limpieza de Salón los Espejos',
            'Limpieza de Salón Juan Germán Roscio',
            'Limpieza de Área de Presidencia',
            'Limpieza de Área de Administración',
            'Limpieza de Área de Legislación y Consultorio',
            'Limpieza de Jardines y Estacionamiento',
            'Recolección de Basura al Camión del Aseo',
            'Limpieza de los Baños'
        ];

        // Agregar actividades del lunes si no existen
        if (this.activities.monday.length === 0) {
            mondayActivities.forEach(activity => {
                this.activities.monday.push({
                    id: this.generateId(),
                    name: activity,
                    status: 'pending',
                    time: '08:00',
                    description: '',
                    date: this.getCurrentWeekMonday(),
                    isPredefined: true
                });
            });
        }

        // Actividades para otros días (más genéricas)
        const otherDaysActivities = [
            'Limpieza general de oficinas',
            'Limpieza de baños',
            'Recolección de basura',
            'Limpieza de áreas comunes',
            'Mantenimiento de jardines'
        ];

        ['tuesday', 'wednesday', 'thursday', 'friday'].forEach(day => {
            if (this.activities[day].length === 0) {
                otherDaysActivities.forEach(activity => {
                    this.activities[day].push({
                        id: this.generateId(),
                        name: activity,
                        status: 'pending',
                        time: '08:00',
                        description: '',
                        date: this.getCurrentWeekDate(day),
                        isPredefined: false
                    });
                });
            }
        });

        this.saveActivities();
        this.renderActivities();
    }

    // Obtener fecha del lunes de la semana actual
    getCurrentWeekMonday() {
        const today = new Date();
        const day = today.getDay();
        const diff = today.getDate() - day + (day === 0 ? -6 : 1);
        const monday = new Date(today.setDate(diff));
        return monday.toISOString().split('T')[0];
    }

    // Obtener fecha de un día específico de la semana actual
    getCurrentWeekDate(dayName) {
        const monday = new Date(this.getCurrentWeekMonday());
        const dayMap = {
            'monday': 0,
            'tuesday': 1,
            'wednesday': 2,
            'thursday': 3,
            'friday': 4
        };
        
        const targetDate = new Date(monday);
        targetDate.setDate(monday.getDate() + dayMap[dayName]);
        return targetDate.toISOString().split('T')[0];
    }

    // Generar ID único
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    // Renderizar actividades
    renderActivities() {
        const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
        
        days.forEach(day => {
            const container = document.getElementById(`${day}-activities`);
            container.innerHTML = '';

            if (this.activities[day]) {
                this.activities[day].forEach(activity => {
                    const activityElement = this.createActivityElement(activity);
                    container.appendChild(activityElement);
                });
            }
        });
    }

    // Crear elemento de actividad
    createActivityElement(activity) {
        const div = document.createElement('div');
        div.className = `activity-item ${activity.status} ${activity.isPredefined ? 'predefined' : ''}`;
        div.dataset.activityId = activity.id;

        div.innerHTML = `
            <span class="activity-name">${activity.name}</span>
            <div class="activity-controls">
                <button class="btn-status ${activity.status}" data-status="${activity.status}" 
                        onclick="cronogramaManager.updateActivityStatus('${activity.id}', '${this.getNextStatus(activity.status)}')">
                    ${this.getStatusText(activity.status)}
                </button>
                <button class="btn-edit" onclick="cronogramaManager.openEditActivityModal('${activity.id}')" 
                        style="background: #3498db; font-size: 10px; padding: 4px 8px; margin-left: 5px;">
                    ✏️
                </button>
                <button class="btn-status" onclick="cronogramaManager.deleteActivity('${activity.id}')" 
                        style="background: #e74c3c; font-size: 10px; padding: 4px 8px; margin-left: 5px;">
                    🗑️
                </button>
            </div>
        `;

        return div;
    }

    // Obtener siguiente estado
    getNextStatus(currentStatus) {
        const statusFlow = {
            'pending': 'in-progress',
            'in-progress': 'completed',
            'completed': 'pending',
            'cancelled': 'pending'
        };
        return statusFlow[currentStatus] || 'pending';
    }

    // Obtener texto del estado
    getStatusText(status) {
        const statusTexts = {
            'pending': 'Pendiente',
            'in-progress': 'En Progreso',
            'completed': 'Completado',
            'cancelled': 'Cancelado'
        };
        return statusTexts[status] || 'Pendiente';
    }

    // Actualizar estado de actividad
    updateActivityStatus(activityId, newStatus) {
        const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
        
        for (const day of days) {
            if (this.activities[day]) {
                const activity = this.activities[day].find(a => a.id === activityId);
                if (activity) {
                    activity.status = newStatus;
                    activity.lastUpdated = new Date().toISOString();
                    this.saveActivities();
                    this.renderActivities();
                    break;
                }
            }
        }
    }

    // Eliminar actividad
    deleteActivity(activityId) {
        if (confirm('¿Estás seguro de que quieres eliminar esta actividad?')) {
            const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
            
            for (const day of days) {
                if (this.activities[day]) {
                    const index = this.activities[day].findIndex(a => a.id === activityId);
                    if (index !== -1) {
                        this.activities[day].splice(index, 1);
                        this.saveActivities();
                        this.renderActivities();
                        break;
                    }
                }
            }
        }
    }

    // Abrir modal para agregar o editar actividad
    openActivityModal(activity = null) {
        const modalTitle = document.getElementById('activityModalTitle');
        const submitBtn = document.getElementById('submitActivityBtn');
        const activityIdInput = document.getElementById('activityId');
        const activityNameInput = document.getElementById('activityName');
        const activityDayInput = document.getElementById('activityDay');
        const activityTimeInput = document.getElementById('activityTime');
        const activityDescriptionInput = document.getElementById('activityDescription');

        this.resetForm(); // Limpiar el formulario primero

        if (activity) {
            // Modo edición
            modalTitle.textContent = 'Editar Actividad';
            submitBtn.textContent = 'Guardar Cambios';
            activityIdInput.value = activity.id;
            activityNameInput.value = activity.name;
            activityDayInput.value = this.getDayNameFromDate(activity.date);
            activityTimeInput.value = activity.time;
            activityDescriptionInput.value = activity.description;
        } else {
            // Modo agregar
            modalTitle.textContent = 'Agregar Nueva Actividad';
            submitBtn.textContent = 'Agregar Actividad';
            activityIdInput.value = '';
        }
        this.openModal('activityModal');
    }

    // Abrir modal de edición de actividad
    openEditActivityModal(activityId) {
        const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
        let activityToEdit = null;
        for (const day of days) {
            if (this.activities[day]) {
                activityToEdit = this.activities[day].find(a => a.id === activityId);
                if (activityToEdit) {
                    break;
                }
            }
        }
        if (activityToEdit) {
            this.openActivityModal(activityToEdit);
        }
    }

    // Obtener nombre del día a partir de la fecha
    getDayNameFromDate(dateString) {
        const date = new Date(dateString);
        const dayIndex = date.getDay(); // 0 for Sunday, 1 for Monday, etc.
        const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
        return dayNames[dayIndex];
    }

    // Agregar o actualizar actividad
    addActivity() {
        const activityId = document.getElementById('activityId').value;
        const name = document.getElementById('activityName').value;
        const day = document.getElementById('activityDay').value;
        const time = document.getElementById('activityTime').value;
        const description = document.getElementById('activityDescription').value;

        if (activityId) {
            // Actualizar actividad existente
            this.updateActivity(activityId, name, day, time, description);
        } else {
            // Agregar nueva actividad
            const newActivity = {
                id: this.generateId(),
                name: name,
                status: 'pending',
                time: time || '08:00',
                description: description,
                date: this.getCurrentWeekDate(day),
                isPredefined: false,
                createdAt: new Date().toISOString()
            };

            if (!this.activities[day]) {
                this.activities[day] = [];
            }

            this.activities[day].push(newActivity);
            this.saveActivities();
            this.renderActivities();
        }
        this.closeModal('activityModal');
        this.resetForm();
    }

    // Actualizar actividad existente
    updateActivity(activityId, name, day, time, description) {
        const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
        for (const d of days) {
            if (this.activities[d]) {
                const activityIndex = this.activities[d].findIndex(a => a.id === activityId);
                if (activityIndex !== -1) {
                    const activity = this.activities[d][activityIndex];
                    activity.name = name;
                    activity.time = time || '08:00';
                    activity.description = description;
                    activity.date = this.getCurrentWeekDate(day);
                    activity.lastUpdated = new Date().toISOString();

                    // Si el día de la actividad cambia, moverla al nuevo día
                    if (d !== day) {
                        this.activities[d].splice(activityIndex, 1);
                        if (!this.activities[day]) {
                            this.activities[day] = [];
                        }
                        this.activities[day].push(activity);
                    }
                    this.saveActivities();
                    this.renderActivities();
                    return;
                }
            }
        }
    }

    // Resetear formulario
    resetForm() {
        document.getElementById('activityForm').reset();
        document.getElementById('activityId').value = '';
        document.getElementById('activityModalTitle').textContent = 'Agregar Nueva Actividad';
        document.getElementById('submitActivityBtn').textContent = 'Agregar Actividad';
    }

    // Abrir modal
    openModal(modalId) {
        document.getElementById(modalId).style.display = 'block';
    }

    // Cerrar modal
    closeModal(modalId) {
        document.getElementById(modalId).style.display = 'none';
    }

    // Filtrar actividades por fecha
    filterActivitiesByDate(selectedDate) {
        // Esta función se puede expandir para filtrar actividades por fecha específica
        console.log('Filtrando por fecha:', selectedDate);
    }

    // Generar reporte
    generateReport() {
        const reportContent = document.getElementById('reportContent');
        let reportHTML = '';

        // Estadísticas generales
        const stats = this.calculateStats();
        reportHTML += `
            <div class="report-section">
                <h4>📊 Estadísticas Generales</h4>
                <div class="activity-summary">
                    <span>Total de Actividades:</span>
                    <strong>${stats.total}</strong>
                </div>
                <div class="activity-summary">
                    <span>Completadas:</span>
                    <strong style="color: #27ae60;">${stats.completed}</strong>
                </div>
                <div class="activity-summary">
                    <span>En Progreso:</span>
                    <strong style="color: #3498db;">${stats.inProgress}</strong>
                </div>
                <div class="activity-summary">
                    <span>Pendientes:</span>
                    <strong style="color: #f39c12;">${stats.pending}</strong>
                </div>
                <div class="activity-summary">
                    <span>Canceladas:</span>
                    <strong style="color: #e74c3c;">${stats.cancelled}</strong>
                </div>
            </div>
        `;

        // Reporte por día
        const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
        const dayNames = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];

        days.forEach((day, index) => {
            if (this.activities[day] && this.activities[day].length > 0) {
                const dayStats = this.calculateDayStats(day);
                reportHTML += `
                    <div class="report-section">
                        <h4>📅 ${dayNames[index]}</h4>
                        <div class="activity-summary">
                            <span>Total:</span>
                            <strong>${dayStats.total}</strong>
                        </div>
                        <div class="activity-summary">
                            <span>Completadas:</span>
                            <strong style="color: #27ae60;">${dayStats.completed}</strong>
                        </div>
                        <div class="activity-summary">
                            <span>Pendientes:</span>
                            <strong style="color: #f39c12;">${dayStats.pending}</strong>
                        </div>
                    </div>
                `;
            }
        });

        reportContent.innerHTML = reportHTML;
    }

    // Calcular estadísticas generales
    calculateStats() {
        const stats = {
            total: 0,
            completed: 0,
            inProgress: 0,
            pending: 0,
            cancelled: 0
        };

        const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
        
        days.forEach(day => {
            if (this.activities[day]) {
                this.activities[day].forEach(activity => {
                    stats.total++;
                    stats[activity.status]++;
                });
            }
        });

        return stats;
    }

    // Calcular estadísticas por día
    calculateDayStats(day) {
        const stats = {
            total: 0,
            completed: 0,
            pending: 0
        };

        if (this.activities[day]) {
            this.activities[day].forEach(activity => {
                stats.total++;
                if (activity.status === 'completed') {
                    stats.completed++;
                } else if (activity.status === 'pending') {
                    stats.pending++;
                }
            });
        }

        return stats;
    }
}

// Inicializar la aplicación
let cronogramaManager;

document.addEventListener('DOMContentLoaded', () => {
    cronogramaManager = new CronogramaManager();
});

// Funciones globales para uso en HTML
function updateActivityStatus(activityId, newStatus) {
    cronogramaManager.updateActivityStatus(activityId, newStatus);
}

function deleteActivity(activityId) {
    cronogramaManager.deleteActivity(activityId);
}
