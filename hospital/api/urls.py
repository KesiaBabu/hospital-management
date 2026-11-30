from django.urls import path

from . import views as v

urlpatterns = [
    # --- auth -------------------------------------------------------------
    path('auth/csrf/', v.csrf),
    path('auth/login/', v.login_view),
    path('auth/logout/', v.logout_view),
    path('auth/me/', v.me),
    path('auth/forgot-password/', v.forgot_password),
    path('auth/change-password/', v.change_password),
    path('register/doctor/', v.register_doctor),
    path('register/pharmacy/', v.register_pharmacy),

    # --- shared lookups ---------------------------------------------------
    path('public/departments/', v.public_departments),
    path('ajax/get_doctors/', v.get_doctors_by_department),
    path('departments/', v.departments),
    path('departments/<int:pk>/', v.department_detail),
    path('doctors/', v.doctors_list),

    # --- reception --------------------------------------------------------
    path('patients/', v.patients),
    path('patients/<int:pk>/', v.patient_detail),
    path('patients/<int:pk>/appointments/', v.patient_appointment_create),
    path('patients/lookup/<str:patient_id>/', v.patient_lookup),
    path('patients/lookup/<str:patient_id>/appointments/', v.patient_appointments),
    path('appointments/book/', v.book_appointment),
    path('appointments/<int:pk>/', v.appointment_detail),
    path('appointments/<int:pk>/cancel/', v.cancel_appointment),
    path('appointments/<int:pk>/consultation/', v.submit_consultation),
    path('schedule/', v.schedule),
    path('schedule/overview/', v.schedule_overview),
    path('consultations/<int:pk>/download/', v.consultation_download),

    # --- doctor -----------------------------------------------------------
    path('doctor/profile/', v.doctor_profile),
    path('doctor/appointments/', v.doctor_appointments),
    path('doctor/notifications/', v.doctor_notifications),
    path('doctor/patients/<str:patient_id>/history/', v.doctor_patient_history),
    path('doctor/reassign/patients/', v.reassign_patients),
    path('doctor/reassign/', v.reassign_patient),
    path('doctor/reassigned/', v.reassigned_list),
    path('doctor/reassigned/<int:pk>/', v.reassigned_detail),
    path('doctor/reassigned/<int:pk>/consult/', v.reassigned_consult),

    # --- pharmacy ---------------------------------------------------------
    path('pharmacy/prescriptions/', v.prescriptions),
    path('pharmacy/prescriptions/recent/', v.recent_prescriptions),
    path('pharmacy/patients/<str:patient_id>/bills/', v.patient_bills),
    path('medicines/', v.medicines),
    path('medicines/<int:pk>/', v.medicine_detail),
    path('bills/', v.bill_create),
    path('bills/<int:pk>/', v.bill_detail),
    path('bills/<int:pk>/download/', v.bill_download),
]
