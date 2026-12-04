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
    {"id": 1, "title": "Разработка веб-приложения для учёта студенческих проектов", "description": "Создание платформы для публикации и курирования ВКР.", "program": 1, "faculty": "Информационные технологии", "supervisor": "Анна Смирнова", "supervisor_id": 5, "status": "open", "student_id": None},
    {"id": 2, "title": "Проектирование микросервисной архитектуры для вузовского портала", "description": "Исследование и реализация прототипа портала.", "program": 2, "faculty": "Информационные технологии", "supervisor": "Олег Дроздов", "supervisor_id": 6, "status": "open", "student_id": None},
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
    new_app = application.dict()
    new_app["id"] = int(datetime.datetime.now().timestamp())
    new_app["status"] = "pending"
    new_app["created_at"] = datetime.datetime.now().isoformat()
    
    applications.append(new_app)
    return new_app