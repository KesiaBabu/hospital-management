"""
REST API for the Mediport Hospital Management System.

Every endpoint here mirrors the behaviour of a view in ``hospital/views.py``
(same models, same validation messages, same rules). The original views, URLs
and templates are left untouched, so the classic server-rendered site keeps
working next to this API.

Permission model (identical to the original):
  * views decorated with ``@login_required``  -> ``IsAuthenticated``
  * views without the decorator               -> ``AllowAny``
Role separation (reception / doctor / pharmacy) is a UI concern in the original
project (different base templates per role) and is mirrored by the frontend.
"""
import logging
import random
import string
from datetime import date, datetime
from decimal import Decimal

from django.conf import settings
from django.contrib.auth import (
    authenticate, login, logout as django_logout, update_session_auth_hash,
)
from django.core.exceptions import ValidationError
from django.core.mail import send_mail
from django.core.validators import EmailValidator, validate_email
from django.db import IntegrityError, transaction
from django.http import HttpResponse
from django.middleware.csrf import get_token
from django.shortcuts import get_object_or_404
from django.template.loader import get_template
from django.utils import timezone
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from xhtml2pdf import pisa

from hospital.context_processors import doctor_notification_counts
from hospital.models import (
    Appointment, Bill, BillItem, Consultation, CustomUser, Department,
    Medicine, PatientReassignment, patient, userdetails,
)

from .serializers import (
    AppointmentSerializer, BillSerializer, ConsultationSerializer,
    DepartmentSerializer, DoctorSerializer, MedicineSerializer,
    PatientSerializer, ReassignmentSerializer, UserSerializer,
)

logger = logging.getLogger(__name__)

MAX_APPOINTMENTS_PER_DAY = 5  # same limit as book_appointment / doctor_schedule


# --------------------------------------------------------------------------- #
# helpers
# --------------------------------------------------------------------------- #
def err(message, status=400, **extra):
    return Response({'detail': message, **extra}, status=status)


def send_mail_safe(subject, message, from_email, recipients):
    """
    The original views let a mail failure crash the request *after* the database
    write had already happened. Here the write stands and the caller is told
    whether the e-mail went out.
    """
    try:
        send_mail(subject, message, from_email, recipients)
        return True
    except Exception:  # noqa: BLE001 - SMTP not configured, network, etc.
        logger.exception('Could not send e-mail "%s" to %s', subject, recipients)
        return False


def parse_local_datetime(value):
    """datetime-local input ("2025-01-31T10:30"), interpreted in settings.TIME_ZONE."""
    if not value:
        raise ValueError('missing')
    for fmt in ('%Y-%m-%dT%H:%M', '%Y-%m-%dT%H:%M:%S'):
        try:
            parsed = datetime.strptime(value, fmt)
            return timezone.make_aware(parsed) if timezone.is_naive(parsed) else parsed
        except ValueError:
            continue
    raise ValueError('bad format')


def day_bounds(day):
    start = timezone.make_aware(datetime.combine(day, datetime.min.time()))
    end = timezone.make_aware(datetime.combine(day, datetime.max.time()))
    return start, end


def unique_token():
    while True:
        token = str(random.randint(100000, 999999))
        if not Appointment.objects.filter(token_number=token).exists():
            return token


def generate_patient_id():
    return ''.join(random.choices(string.ascii_uppercase + string.digits, k=8))


def is_valid_email(email):
    try:
        validate_email(email)
        return True
    except ValidationError:
        return False


def as_int(value):
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


def render_pdf(template_name, context, filename):
    html = get_template(template_name).render(context)
    response = HttpResponse(content_type='application/pdf')
    response['Content-Disposition'] = f'attachment; filename="{filename}"'
    status = pisa.CreatePDF(html, dest=response)
    if status.err:
        return HttpResponse('PDF generation failed', status=500)
    return response


# --------------------------------------------------------------------------- #
# authentication  (loginfun / logout / forgot_password / change_password)
# --------------------------------------------------------------------------- #
@api_view(['GET'])
@permission_classes([AllowAny])
def csrf(request):
    """Sets the ``csrftoken`` cookie the frontend echoes back as X-CSRFToken."""
    return Response({'csrfToken': get_token(request)})


@api_view(['POST'])
@permission_classes([AllowAny])
def login_view(request):
    username = request.data.get('username') or ''
    password = request.data.get('password') or ''
    user = authenticate(username=username, password=password)
    if user is None:
        return err('Invalid Username or Password. Try Again')
    login(request, user)
    payload = {'user': UserSerializer(user).data}
    if str(user.user_type) != '1':  # reception gets no welcome flash in the original
        payload['message'] = f'Welcome {username} !!'
    return Response(payload)


@api_view(['POST'])
@permission_classes([AllowAny])
def logout_view(request):
    if request.user.is_authenticated:
        django_logout(request)
    return Response({'detail': 'Logged out.'})


@api_view(['GET'])
def me(request):
    data = UserSerializer(request.user).data
    data['new_appointments_count'] = doctor_notification_counts(request)['new_appointments_count']
    return Response(data)


@api_view(['POST'])
@permission_classes([AllowAny])
def forgot_password(request):
    username_or_email = request.data.get('username_or_email') or ''
    new_password = request.data.get('new_password')
    confirm_password = request.data.get('confirm_password')

    if new_password != confirm_password:
        return err('Passwords do not match.')
    if not new_password:
        return err('Password is required.')

    user = CustomUser.objects.filter(username=username_or_email).first()
    if user is None:
        try:
            user = CustomUser.objects.get(email=username_or_email)
        except (CustomUser.DoesNotExist, CustomUser.MultipleObjectsReturned):
            return err('No user found with that username or email.')

    user.set_password(new_password)
    user.save()
    return Response({'detail': 'Password reset successfully. Please login.'})


@api_view(['POST'])
def change_password(request):
    """Shared by doctor (change_password) and pharmacy (p_change_password) - identical rules."""
    old_password = request.data.get('old_password') or ''
    new_password1 = request.data.get('new_password1') or ''
    new_password2 = request.data.get('new_password2') or ''

    if not request.user.check_password(old_password):
        return err('Old password is incorrect.')
    if new_password1 != new_password2:
        return err('New passwords do not match.')
    if len(new_password1) < 8:
        return err('Password must be at least 8 characters long.')
    if not any(c.isupper() for c in new_password1):
        return err('Password must contain at least one uppercase letter.')
    if not any(c.islower() for c in new_password1):
        return err('Password must contain at least one lowercase letter.')
    if not any(c.isdigit() for c in new_password1):
        return err('Password must contain at least one digit.')
    if not any(c in string.punctuation for c in new_password1):
        return err('Password must contain at least one special character.')

    request.user.set_password(new_password1)
    request.user.save()
    update_session_auth_hash(request, request.user)
    return Response({'detail': 'Your password was successfully updated!'})


# --------------------------------------------------------------------------- #
# sign-up  (doc_reg / pha_reg) - public, like the originals
# --------------------------------------------------------------------------- #
def _validate_signup(request):
    data = request.data
    required = ['firstname', 'lastname', 'username', 'email', 'number']
    if any(not (data.get(f) or '').strip() for f in required):
        return None, err('Please fill in all required fields.')
    try:
        EmailValidator()(data['email'])
    except ValidationError:
        return None, err('Invalid email format')
    if CustomUser.objects.filter(username=data['username']).exists():
        return None, err('Username already exists !!')
    return data, None


def _send_credentials(first_name, password, email):
    subject = 'Thank you for registration'
    message = (f'Hello {first_name},\n\nYour account has been created successfully.\n\n'
               f'Your password: {password}\n\nThank you!')
    return send_mail_safe(subject, message, settings.EMAIL_HOST_USER, [email])


def _signup_response(email_sent):
    if email_sent:
        return Response({'detail': 'Password has been sent to your email. Please check your inbox.',
                         'email_sent': True}, status=201)
    return Response({'detail': 'Account created, but the password e-mail could not be sent. '
                               'Check the e-mail settings of the server.',
                     'email_sent': False}, status=201)


@api_view(['POST'])
@permission_classes([AllowAny])
def register_doctor(request):
    data, error = _validate_signup(request)
    if error:
        return error
    department = Department.objects.filter(id=as_int(data.get('department') or data.get('sel'))).first()
    if department is None:
        return err('Please select a valid department.')

    password = str(random.randint(100000, 999999))
    with transaction.atomic():
        # user_type is fixed to '2' (the original form posts it as a hidden constant)
        user = CustomUser.objects.create_user(
            username=data['username'], password=password, first_name=data['firstname'],
            last_name=data['lastname'], email=data['email'], user_type='2')
        userdetails(user=user, number=data['number'], image=request.FILES.get('image'),
                    department=department).save()
    return _signup_response(_send_credentials(data['firstname'], password, data['email']))


@api_view(['POST'])
@permission_classes([AllowAny])
def register_pharmacy(request):
    data, error = _validate_signup(request)
    if error:
        return error
    if CustomUser.objects.filter(email=data['email']).exists():
        return err('Email already exists !!')

    password = str(random.randint(100000, 999999))
    with transaction.atomic():
        user = CustomUser.objects.create_user(
            username=data['username'], password=password, first_name=data['firstname'],
            last_name=data['lastname'], email=data['email'], user_type='3')
        userdetails(user=user, number=data['number']).save()
    return _signup_response(_send_credentials(data['firstname'], password, data['email']))


# --------------------------------------------------------------------------- #
# departments  (signup_doctor / show_dept / add_dept / delete_dept)
# --------------------------------------------------------------------------- #
@api_view(['GET'])
@permission_classes([AllowAny])
def public_departments(request):
    """Used by the doctor sign-up page (signup_doctor is public in the original)."""
    return Response(DepartmentSerializer(Department.objects.all(), many=True).data)


@api_view(['GET', 'POST'])
def departments(request):
    if request.method == 'POST':
        name = (request.data.get('department_name') or '').strip()
        description = (request.data.get('description') or '').strip()
        if not name or not description:
            return err('Department name and description are required.')
        dept = Department.objects.create(department_name=name, description=description)
        return Response(DepartmentSerializer(dept).data, status=201)
    return Response(DepartmentSerializer(Department.objects.all(), many=True).data)


@api_view(['DELETE'])
def department_detail(request, pk):
    dept = get_object_or_404(Department, id=pk)
    dept.delete()
    return Response({'detail': 'Department deleted.'})


# --------------------------------------------------------------------------- #
# doctors  (appointment_form / book_appointment / reassign filters, ajax lookup)
# --------------------------------------------------------------------------- #
@api_view(['GET'])
@permission_classes([AllowAny])
def get_doctors_by_department(request):
    """Same JSON shape as hospital.views.get_doctors_by_department (public)."""
    dept_id = request.query_params.get('dept_id')
    doctors = []
    if dept_id:
        qs = CustomUser.objects.filter(
            userdetails__department__id=dept_id, user_type='2').distinct()
        doctors = [{'id': d.id, 'name': d.get_full_name()} for d in qs]
    return Response({'doctors': doctors})


@api_view(['GET'])
def doctors_list(request):
    qs = CustomUser.objects.filter(user_type='2')
    dept = as_int(request.query_params.get('department'))
    if dept:
        qs = qs.filter(userdetails__department__id=dept).distinct()
    return Response(DoctorSerializer(qs, many=True).data)


# --------------------------------------------------------------------------- #
# patients  (register_patient / r_search_result / appointment_details)
# --------------------------------------------------------------------------- #
@api_view(['GET', 'POST'])
def patients(request):
    if request.method == 'GET':  # create_bill needs the full patient list
        return Response(PatientSerializer(patient.objects.all(), many=True).data)

    d = request.data
    name, address = (d.get('pname') or '').strip(), (d.get('paddress') or '').strip()
    mobile, email = (d.get('pnumber') or '').strip(), (d.get('email') or '').strip()
    if not (name and address and mobile and email):
        return err('Please fill in all required fields.')
    if not is_valid_email(email):
        return err('Invalid email address!')

    for _ in range(10):
        patient_id = generate_patient_id()
        if not patient.objects.filter(patient_id=patient_id).exists():
            break
    pat = patient.objects.create(patient_name=name, patient_address=address,
                                 mobile_number=mobile, email=email, patient_id=patient_id)
    message = f'Hello {name},\n\nYour unique Patient ID: {patient_id}\n\nThank you for registering!'
    sent = send_mail_safe('Patient Registered', message, settings.EMAIL_HOST_USER, [email])
    return Response({'patient': PatientSerializer(pat).data, 'email_sent': sent,
                     'detail': 'Patient registered successfully.'}, status=201)


@api_view(['GET'])
def patient_detail(request, pk):
    return Response(PatientSerializer(get_object_or_404(patient, id=pk)).data)


@api_view(['GET'])
def patient_lookup(request, patient_id):
    """r_search_result: patient + upcoming appointments + consultation history."""
    pat = patient.objects.filter(patient_id=patient_id).first()
    if pat is None:
        return err('No patient found with the specified ID.', status=404)

    now = timezone.now()
    all_appointments = Appointment.objects.filter(patient=pat)
    consulted_ids = Consultation.objects.filter(
        appointment__in=all_appointments).values_list('appointment_id', flat=True)
    appointments = all_appointments.exclude(id__in=consulted_ids)
    upcoming = appointments.filter(appointment_date__gt=now).order_by('appointment_date')
    consultations = Consultation.objects.filter(appointment__in=all_appointments)

    return Response({
        'patient': PatientSerializer(pat).data,
        'upcoming_appointments': AppointmentSerializer(upcoming, many=True).data,
        'consultations': ConsultationSerializer(consultations, many=True).data,
    })


@api_view(['GET'])
def patient_appointments(request, patient_id):
    """appointment_details: every appointment of a patient (by patient_id string)."""
    qs = Appointment.objects.filter(patient__patient_id=patient_id)
    return Response(AppointmentSerializer(qs, many=True).data)


# --------------------------------------------------------------------------- #
# appointments  (appointment_form / book_appointment / cancel_appointment)
# --------------------------------------------------------------------------- #
@api_view(['GET'])
def appointment_detail(request, pk):
    return Response(AppointmentSerializer(get_object_or_404(Appointment, id=pk)).data)


def _lookup_department_doctor(data):
    department = Department.objects.filter(pk=as_int(data.get('department'))).first()
    doctor = CustomUser.objects.filter(pk=as_int(data.get('doctor'))).first()
    if department is None:
        return None, None, err('Selected department does not exist.')
    if doctor is None:
        return None, None, err('Selected doctor does not exist.')
    return department, doctor, None


@api_view(['POST'])
def patient_appointment_create(request, pk):
    """appointment_form (POST): book for a just-registered patient (no daily limit, as original)."""
    patient_instance = get_object_or_404(patient, id=pk)
    department, doctor, error = _lookup_department_doctor(request.data)
    if error:
        return error
    try:
        appointment_date = parse_local_datetime(request.data.get('appointment_date'))
    except ValueError:
        return err('Please fill in the appointment date and time before submitting.')

    token_number = unique_token()
    appointment = Appointment.objects.create(
        patient=patient_instance, department=department, doctor=doctor,
        token_number=token_number, appointment_date=appointment_date)
    sent = send_mail_safe(
        'Appointment Confirmation',
        f'Thank you for scheduling an appointment. Your token number is {token_number}.',
        settings.EMAIL_HOST_USER, [patient_instance.email])
    return Response({'appointment': AppointmentSerializer(appointment).data, 'email_sent': sent,
                     'detail': 'Appointment created.'}, status=201)


@api_view(['POST'])
def book_appointment(request):
    """book_appointment (POST): by patient_id string, max 5 appointments per doctor per day."""
    d = request.data
    try:
        appointment_date = parse_local_datetime(d.get('appointment_date'))
    except ValueError:
        return err('Please select a valid appointment date and time.')

    patient_obj = patient.objects.filter(patient_id=(d.get('patient_id') or '').strip()).first()
    if patient_obj is None:
        return err('Patient ID does not exist. Please enter a valid Patient ID.')

    department, doctor, error = _lookup_department_doctor(d)
    if error:
        return error

    start, end = day_bounds(timezone.localtime(appointment_date).date())
    count = Appointment.objects.filter(doctor=doctor, appointment_date__range=(start, end)).count()
    if count >= MAX_APPOINTMENTS_PER_DAY:
        return err('This doctor already has 5 appointments on the selected date. '
                   'Please choose another date or doctor.')

    token_number = unique_token()
    appointment = Appointment.objects.create(
        patient=patient_obj, department=department, doctor=doctor,
        token_number=token_number, appointment_date=appointment_date)
    sent = send_mail_safe(
        'Appointment Confirmation',
        f'Your appointment is confirmed. Token Number: {token_number}',
        settings.DEFAULT_FROM_EMAIL, [patient_obj.email])
    return Response({'appointment': AppointmentSerializer(appointment).data, 'email_sent': sent,
                     'detail': 'Appointment booked.'}, status=201)


@api_view(['POST'])
def cancel_appointment(request, pk):
    appointment = get_object_or_404(Appointment, id=pk)
    if appointment.appointment_date > timezone.now():
        appointment.delete()
        return Response({'detail': 'Appointment cancelled successfully.'})
    return err('Cannot cancel past appointments.')


# --------------------------------------------------------------------------- #
# doctor's schedule  (doctor_schedule / doctor_schedule_view)
# --------------------------------------------------------------------------- #
@api_view(['GET'])
def schedule(request):
    q = request.query_params
    department = as_int(q.get('department'))
    doctor_id = as_int(q.get('doctor'))
    date_str = q.get('date')

    doctors = []
    if department:
        doctors = CustomUser.objects.filter(
            user_type='2', userdetails__department__id=department).distinct()

    appointments, doctor_obj, available_slots = [], None, None
    if doctor_id and date_str:
        try:
            selected_date = datetime.strptime(date_str, '%Y-%m-%d').date()
        except ValueError:
            return err('Invalid date.')
        doctor_obj = get_object_or_404(CustomUser, id=doctor_id)
        start, end = day_bounds(selected_date)
        qs = Appointment.objects.filter(
            doctor=doctor_obj, appointment_date__range=(start, end)).order_by('appointment_date')
        appointments = list(qs)
        available_slots = MAX_APPOINTMENTS_PER_DAY - len(appointments)

    return Response({
        'doctors': DoctorSerializer(doctors, many=True).data,
        'selected_doctor': DoctorSerializer(doctor_obj).data if doctor_obj else None,
        'appointments': AppointmentSerializer(appointments, many=True).data,
        'available_slots': available_slots,
        'max_slots': MAX_APPOINTMENTS_PER_DAY,
    })


@api_view(['GET'])
def schedule_overview(request):
    """doctor_schedule_view: every doctor with their appointments on a date (default today)."""
    date_str = request.query_params.get('date') or date.today().isoformat()
    try:
        selected_date = datetime.strptime(date_str, '%Y-%m-%d').date()
    except ValueError:
        return err('Invalid date.')
    start, end = day_bounds(selected_date)

    result = []
    for doctor in CustomUser.objects.filter(user_type='2'):
        appts = Appointment.objects.filter(
            doctor=doctor, appointment_date__range=(start, end)).order_by('appointment_date')
        info = DoctorSerializer(doctor).data
        result.append({
            'doctor': info,
            'department': info['department']['department_name'] if info['department'] else 'N/A',
            'appointments': AppointmentSerializer(appts, many=True).data,
        })
    return Response({'date': selected_date.isoformat(), 'schedule': result})


# --------------------------------------------------------------------------- #
# consultation PDF  (download_consultation_summary)
# --------------------------------------------------------------------------- #
@api_view(['GET'])
def consultation_download(request, pk):
    consultation = get_object_or_404(Consultation, id=pk)
    return render_pdf('reception/consultation_pdf.html', {'consultation': consultation},
                      f'consultation_{consultation.id}.pdf')


# --------------------------------------------------------------------------- #
# doctor area
# --------------------------------------------------------------------------- #
@api_view(['GET'])
def doctor_profile(request):
    """doc_home"""
    details = userdetails.objects.filter(user=request.user).select_related('department').first()
    if details is None:
        return err('No doctor profile found for this account.', status=404)
    return Response({
        'doctor': UserSerializer(request.user).data,
        'number': details.number,
        'image': details.image.url if details.image else None,
        'department': DepartmentSerializer(details.department).data if details.department else None,
    })


@api_view(['GET'])
def doctor_appointments(request):
    """appointment_list"""
    qs = Appointment.objects.filter(
        doctor=request.user, doctor__user_type='2').order_by('-appointment_date')
    return Response(AppointmentSerializer(qs, many=True).data)


@api_view(['POST'])
def submit_consultation(request, pk):
    """submit_consultation (consultation_form shows the appointment via appointment_detail)."""
    appointment = get_object_or_404(Appointment, id=pk)
    d = request.data
    illness, medicine, when = d.get('illness'), d.get('medicine_name'), d.get('consumption_time')
    if not (illness and medicine and when):
        return err('Illness, medicine name and consumption time are required.')
    consultation = Consultation.objects.create(
        appointment=appointment, medicine_name=medicine, illness=illness, consumption_time=when)
    return Response({'detail': 'Consultation submitted successfully.',
                     'consultation': ConsultationSerializer(consultation).data}, status=201)


@api_view(['GET'])
def doctor_patient_history(request, patient_id):
    """search_patient: a doctor's own consultation history for a patient."""
    if request.user.user_type != '2':
        return err('Only doctors can search patients here.', status=403)

    pat = patient.objects.filter(patient_id=patient_id).first()
    if pat is None:
        return err('No patient found with the specified ID.', status=404)

    appointments = Appointment.objects.filter(doctor=request.user, patient=pat)
    if not appointments.exists():
        return err('No appointments found for this patient with the current doctor.',
                   status=404, level='warning')

    consultations = Consultation.objects.filter(appointment__in=appointments)
    return Response({'patient': PatientSerializer(pat).data,
                     'consultations': ConsultationSerializer(consultations, many=True).data})


@api_view(['GET'])
def doctor_notifications(request):
    """doctor_notifications: upcoming, not-yet-consulted appointments."""
    consulted_ids = Consultation.objects.values_list('appointment_id', flat=True)
    new_appointments = Appointment.objects.filter(
        doctor=request.user, appointment_date__gte=timezone.now()).exclude(id__in=consulted_ids)
    return Response({'new_appointments': AppointmentSerializer(new_appointments, many=True).data,
                     'new_appointments_count': new_appointments.count()})


@api_view(['GET'])
def reassign_patients(request):
    """The patient drop-down of reassign_patient: unique patients from this doctor's appointments."""
    seen, result = set(), []
    for app in Appointment.objects.filter(doctor=request.user).select_related('patient'):
        if app.patient_id not in seen:
            seen.add(app.patient_id)
            result.append(PatientSerializer(app.patient).data)
    return Response(result)


@api_view(['POST'])
def reassign_patient(request):
    d = request.data
    fields = {k: d.get(k) for k in
              ['patient', 'new_doctor', 'department', 'reason', 'illness',
               'medicine_name', 'consumption_time']}
    if not all(fields.values()):
        return err('All fields are required.')
    try:
        selected_patient = patient.objects.get(id=fields['patient'])
        new_doctor = CustomUser.objects.get(id=fields['new_doctor'])
        department = Department.objects.get(pk=fields['department'])
    except patient.DoesNotExist:
        return err('Selected patient does not exist.')
    except CustomUser.DoesNotExist:
        return err('Selected doctor does not exist.')
    except Department.DoesNotExist:
        return err('Selected department does not exist.')
    except (ValueError, TypeError) as exc:
        return err(f'Error: {exc}')

    PatientReassignment.objects.create(
        patient=selected_patient, current_doctor=request.user, new_doctor=new_doctor,
        department=department, illness=fields['illness'], medicine_name=fields['medicine_name'],
        consumption_time=fields['consumption_time'], reassignment_date=timezone.now(),
        reason=fields['reason'])
    return Response({'detail': 'Patient reassigned successfully!'}, status=201)


@api_view(['GET'])
def reassigned_list(request):
    """reassigned_details"""
    qs = PatientReassignment.objects.filter(new_doctor=request.user)
    return Response(ReassignmentSerializer(qs, many=True).data)


@api_view(['GET'])
def reassigned_detail(request, pk):
    reassignment = get_object_or_404(PatientReassignment, id=pk, new_doctor=request.user)
    return Response(ReassignmentSerializer(reassignment).data)


@api_view(['POST'])
def reassigned_consult(request, pk):
    """consult_reassigned_patient (POST)"""
    reassignment = get_object_or_404(PatientReassignment, id=pk, new_doctor=request.user)
    d = request.data
    illness, medicine, when = d.get('illness'), d.get('medicine_name'), d.get('consumption_time')
    if not (illness and medicine and when):
        return err('Illness, medicine name and consumption time are required.')
    if reassignment.department is None:
        return err('This reassignment has no department.')

    try:
        with transaction.atomic():
            appointment = Appointment.objects.create(
                patient=reassignment.patient, department=reassignment.department,
                doctor=request.user, token_number=str(reassignment.id) + 'RS',
                appointment_date=timezone.now())
            Consultation.objects.create(
                appointment=appointment, medicine_name=medicine, illness=illness,
                consumption_time=when)
    except IntegrityError:
        return err('This reassigned patient has already been consulted.')
    return Response({'detail': 'Consultation saved.'}, status=201)


# --------------------------------------------------------------------------- #
# pharmacy area
# --------------------------------------------------------------------------- #
@api_view(['GET'])
def prescriptions(request):
    """pres_details"""
    return Response(ConsultationSerializer(Consultation.objects.all(), many=True).data)


@api_view(['GET'])
def recent_prescriptions(request):
    qs = Consultation.objects.all().order_by('-timestamp')[:3]
    return Response(ConsultationSerializer(qs, many=True).data)


@api_view(['GET', 'POST'])
def medicines(request):
    if request.method == 'GET':  # stock_list
        return Response(MedicineSerializer(Medicine.objects.all(), many=True).data)

    # add_medicine
    name = request.data.get('name')
    if Medicine.objects.filter(name=name).exists():
        return err('Medicine with this name already exists.')
    serializer = MedicineSerializer(data=request.data)
    if not serializer.is_valid():
        return err('Please check the medicine details.', field_errors=serializer.errors)
    serializer.save()
    return Response({'detail': 'Medicine added successfully.', 'medicine': serializer.data}, status=201)


@api_view(['GET', 'PUT', 'DELETE'])
@permission_classes([AllowAny])  # delete_medicine has no @login_required in the original
def medicine_detail(request, pk):
    medicine = get_object_or_404(Medicine, id=pk)

    if request.method == 'DELETE':
        medicine.delete()
        return Response({'detail': 'Medicine deleted.'})

    # edit_medicine (login_required in the original)
    if not request.user.is_authenticated:
        return err('Authentication credentials were not provided.', status=401)
    if request.method == 'GET':
        return Response(MedicineSerializer(medicine).data)

    serializer = MedicineSerializer(medicine, data=request.data)
    if not serializer.is_valid():
        return err('Please check the medicine details.', field_errors=serializer.errors)
    try:
        serializer.save()
    except IntegrityError:
        return err('Medicine with this name already exists.')
    return Response({'detail': 'Medicine updated successfully!', 'medicine': serializer.data})


class _BillError(Exception):
    pass


@api_view(['POST'])
def bill_create(request):
    """
    create_bill. Body: {"patient": <patient pk>, "items": [{"medicine": id, "quantity": n}, ...]}

    Unlike the original, the whole bill is one transaction, so a "Not enough stock"
    error on a later line no longer leaves earlier medicines with reduced stock.
    """
    patient_obj = patient.objects.filter(id=as_int(request.data.get('patient'))).first()
    items = request.data.get('items')
    if patient_obj is None:
        return err('Selected patient does not exist.')
    if not isinstance(items, list) or not items:
        return err('Add at least one medicine.')

    try:
        with transaction.atomic():
            bill = Bill.objects.create(patient=patient_obj, total_amount=0)
            total = Decimal('0')
            for item in items:
                qty = as_int(item.get('quantity')) if isinstance(item, dict) else None
                if not qty or qty < 1:
                    raise _BillError('Quantity must be at least 1.')
                medicine = Medicine.objects.select_for_update().filter(
                    id=as_int(item.get('medicine'))).first()
                if medicine is None:
                    raise _BillError('Selected medicine does not exist.')
                if medicine.quantity < qty:
                    raise _BillError(f'Not enough stock for {medicine.name}')

                total += medicine.price * qty
                BillItem.objects.create(bill=bill, medicine=medicine, quantity=qty,
                                        price=medicine.price)
                medicine.quantity -= qty
                medicine.save()
            bill.total_amount = total
            bill.save()
    except _BillError as exc:
        return err(str(exc))
    return Response(BillSerializer(bill).data, status=201)


@api_view(['GET'])
def bill_detail(request, pk):
    return Response(BillSerializer(get_object_or_404(Bill, id=pk)).data)


@api_view(['GET'])
@permission_classes([AllowAny])  # download_bill_pdf has no @login_required in the original
def bill_download(request, pk):
    bill = get_object_or_404(Bill, id=pk)
    items = list(BillItem.objects.filter(bill=bill).select_related('medicine'))
    for item in items:
        item.subtotal = item.price * item.quantity
    return render_pdf('pharmacy/bill_pdf.html', {'bill': bill, 'items': items}, f'Bill_{bill.id}.pdf')


@api_view(['GET'])
def patient_bills(request, patient_id):
    """search_patient_billing"""
    pat = patient.objects.filter(patient_id=patient_id).first()
    if pat is None:
        return err('Patient ID not found.', status=404)
    bills = Bill.objects.filter(patient=pat).prefetch_related('items__medicine').order_by('-created_at')
    return Response({'patient': PatientSerializer(pat).data,
                     'bills': BillSerializer(bills, many=True).data})
