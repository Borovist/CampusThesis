from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(
    title="CampusThesis API",
    description="API для платформы управления ВКР",
    version="1.0.0"
)

# Разрешаем запросы с фронтенда (CORS)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Данные из script.js ---
topics = [
    # --- Информационные технологии ---
    {"id": 1, "title": "Разработка веб-приложения для учёта студенческих проектов", "description": "Создание платформы для публикации и курирования ВКР студентов с ролевой моделью доступа.", "program": 1, "faculty": "Информационные технологии", "supervisor": "Анна Смирнова", "supervisor_id": 5, "status": "open", "student_id": None},
    {"id": 2, "title": "Проектирование микросервисной архитектуры для вузовского портала", "description": "Исследование и реализация прототипа портала на основе микросервисов и API Gateway.", "program": 2, "faculty": "Информационные технологии", "supervisor": "Олег Дроздов", "supervisor_id": 6, "status": "open", "student_id": None},
    {"id": 3, "title": "Анализ уязвимостей веб-приложений и методы их устранения", "description": "Обзор OWASP Top 10, практические сценарии тестирования и рекомендации по защите.", "program": 3, "faculty": "Информационные технологии", "supervisor": "Анна Смирнова", "supervisor_id": 5, "status": "open", "student_id": None},
    {"id": 4, "title": "Разработка мобильного приложения для расписания занятий", "description": "Кроссплатформенное приложение с синхронизацией расписания и push-уведомлениями.", "program": 1, "faculty": "Информационные технологии", "supervisor": "Олег Дроздов", "supervisor_id": 6, "status": "open", "student_id": None},
    {"id": 5, "title": "Применение машинного обучения для анализа успеваемости студентов", "description": "Построение моделей прогнозирования академических рисков на основе исторических данных.", "program": 2, "faculty": "Информационные технологии", "supervisor": "Анна Смирнова", "supervisor_id": 5, "status": "open", "student_id": None},

    # --- Экономический ---
    {"id": 6, "title": "Оценка эффективности инвестиционных проектов предприятия", "description": "Методика расчёта NPV, IRR и срока окупаемости на примере реального кейса.", "program": 4, "faculty": "Экономический", "supervisor": "Олег Дроздов", "supervisor_id": 6, "status": "open", "student_id": None},
    {"id": 7, "title": "Разработка стратегии продвижения образовательных услуг вуза", "description": "Анализ рынка, сегментация аудитории и план маркетинговых мероприятий.", "program": 5, "faculty": "Экономический", "supervisor": "Анна Смирнова", "supervisor_id": 5, "status": "open", "student_id": None},
    {"id": 8, "title": "Цифровизация бизнес-процессов малого предприятия", "description": "Выбор и внедрение информационной системы, оценка экономического эффекта.", "program": 6, "faculty": "Экономический", "supervisor": "Олег Дроздов", "supervisor_id": 6, "status": "open", "student_id": None},
    {"id": 9, "title": "Анализ финансовой устойчивости коммерческой организации", "description": "Расчёт коэффициентов ликвидности и платёжеспособности, выводы и рекомендации.", "program": 4, "faculty": "Экономический", "supervisor": "Анна Смирнова", "supervisor_id": 5, "status": "open", "student_id": None},
    {"id": 10, "title": "Управление проектами внедрения ERP-систем на предприятии", "description": "Обзор методологий внедрения, риски и план проекта на примере ERP-решения.", "program": 6, "faculty": "Экономический", "supervisor": "Олег Дроздов", "supervisor_id": 6, "status": "open", "student_id": None}
]
applications = []

# --- Модель для заявки ---
class ApplicationCreate(BaseModel):
    topic_id: int
    student_id: int
    student_name: str
    supervisor_id: int

# --- Эндпоинты (API) ---

@app.get("/api/topics", summary="Получить список тем ВКР")
def get_topics():
    return topics

@app.get("/api/applications", summary="Получить список заявок")
def get_applications():
    return applications

@app.post("/api/applications", summary="Подать заявку на тему")
def create_application(application: ApplicationCreate):
    import datetime
    
    # Проверяем, нет ли уже такой заявки от этого студента
    for app in applications:
        if app["topic_id"] == application.topic_id and app["student_id"] == application.student_id:
            return app 

    new_app = application.dict()
    new_app["id"] = len(applications) + 1  
    new_app["status"] = "pending"
    new_app["created_at"] = datetime.datetime.now().isoformat()
    
    applications.append(new_app)
    return new_app


@app.post("/api/applications/{app_id}/approve", summary="Одобрить заявку")
def approve_application(app_id: int):
    for app in applications:
        if app["id"] == app_id:
            app["status"] = "approved"
            # Меняем статус темы
            for topic in topics:
                if topic["id"] == app["topic_id"]:
                    topic["status"] = "taken"
                    topic["student_id"] = app["student_id"]
                    break
            return {"message": "Заявка одобрена", "application": app}
    return {"error": "Заявка не найдена"}
