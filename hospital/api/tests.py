from datetime import timedelta
from decimal import Decimal

from django.core import mail
from django.test import override_settings
from django.utils import timezone
from rest_framework.test import APITestCase

from hospital.models import (
    Appointment, Bill, Consultation, CustomUser, Department, Medicine,
    PatientReassignment, patient, userdetails,
)

PW = 'Secret@123'


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class ApiTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.dept = Department.objects.create(department_name='Cardio', description='Heart')
        cls.reception = CustomUser.objects.create_user('rec', password=PW, user_type='1',
                                                      first_name='Rita', last_name='R', email='r@x.com')
        cls.doc = CustomUser.objects.create_user('doc', password=PW, user_type='2',
                                                first_name='Dan', last_name='D', email='d@x.com')
        cls.doc2 = CustomUser.objects.create_user('doc2', password=PW, user_type='2',
                                                 first_name='Eve', last_name='E', email='e@x.com')
        cls.pharm = CustomUser.objects.create_user('pha', password=PW, user_type='3', email='p@x.com')
        userdetails.objects.create(user=cls.doc, number='1', department=cls.dept)
        userdetails.objects.create(user=cls.doc2, number='2', department=cls.dept)
        cls.pat = patient.objects.create(patient_name='Pat', patient_address='Addr',
                                         mobile_number='9999999999', email='pat@x.com', patient_id='PAT00001')

    def login(self, username):
        self.assertTrue(self.client.login(username=username, password=PW))

    # --- auth ----------------------------------------------------------------
    def test_login_roles_and_errors(self):
        for username, role in [('rec', 'reception'), ('doc', 'doctor'), ('pha', 'pharmacy')]:
            r = self.client.post('/api/auth/login/', {'username': username, 'password': PW}, format='json')
            self.assertEqual(r.status_code, 200)
            self.assertEqual(r.data['user']['role'], role)
            self.client.post('/api/auth/logout/')
        r = self.client.post('/api/auth/login/', {'username': 'rec', 'password': 'bad'}, format='json')
        self.assertEqual(r.status_code, 400)
        self.assertEqual(r.data['detail'], 'Invalid Username or Password. Try Again')

    def test_unauthenticated_is_401(self):
        self.assertEqual(self.client.get('/api/auth/me/').status_code, 401)
        self.assertEqual(self.client.get('/api/patients/').status_code, 401)

    def test_change_password_rules(self):
        self.login('doc')
        def call(old, n1, n2):
            return self.client.post('/api/auth/change-password/',
                                    {'old_password': old, 'new_password1': n1, 'new_password2': n2}, format='json')
        self.assertEqual(call('x', 'Abcdef1!', 'Abcdef1!').data['detail'], 'Old password is incorrect.')
        self.assertEqual(call(PW, 'Abcdef1!', 'other').data['detail'], 'New passwords do not match.')
        self.assertIn('8 characters', call(PW, 'Ab1!', 'Ab1!').data['detail'])
        self.assertIn('uppercase', call(PW, 'abcdef1!', 'abcdef1!').data['detail'])
        self.assertIn('special', call(PW, 'Abcdefg1', 'Abcdefg1').data['detail'])
        self.assertEqual(call(PW, 'Abcdef1!', 'Abcdef1!').status_code, 200)
        self.assertEqual(self.client.get('/api/auth/me/').status_code, 200)  # session kept

    def test_forgot_password(self):
        r = self.client.post('/api/auth/forgot-password/',
                             {'username_or_email': 'd@x.com', 'new_password': 'New@1234',
                              'confirm_password': 'New@1234'}, format='json')
        self.assertEqual(r.status_code, 200)
        self.assertTrue(CustomUser.objects.get(username='doc').check_password('New@1234'))
        r = self.client.post('/api/auth/forgot-password/',
                             {'username_or_email': 'nobody', 'new_password': 'a', 'confirm_password': 'a'},
                             format='json')
        self.assertEqual(r.data['detail'], 'No user found with that username or email.')

    # --- signup ---------------------------------------------------------------
    def test_doctor_signup_forces_role_and_sends_password(self):
        r = self.client.post('/api/register/doctor/', {
            'firstname': 'New', 'lastname': 'Doc', 'username': 'newdoc', 'email': 'nd@x.com',
            'number': '1234567890', 'department': self.dept.id, 'text': '1'})
        self.assertEqual(r.status_code, 201, r.data)
        user = CustomUser.objects.get(username='newdoc')
        self.assertEqual(user.user_type, '2')  # client-supplied role is ignored
        self.assertTrue(userdetails.objects.filter(user=user, department=self.dept).exists())
        self.assertIn('Your password:', mail.outbox[-1].body)
        dup = self.client.post('/api/register/doctor/', {
            'firstname': 'N', 'lastname': 'D', 'username': 'newdoc', 'email': 'z@x.com',
            'number': '1', 'department': self.dept.id})
        self.assertEqual(dup.data['detail'], 'Username already exists !!')

    def test_pharmacy_signup_duplicate_email(self):
        base = {'firstname': 'P', 'lastname': 'H', 'username': 'p1', 'email': 'ph@x.com', 'number': '1'}
        self.assertEqual(self.client.post('/api/register/pharmacy/', base).status_code, 201)
        base['username'] = 'p2'
        self.assertEqual(self.client.post('/api/register/pharmacy/', base).data['detail'],
                         'Email already exists !!')
        self.assertEqual(CustomUser.objects.get(username='p1').user_type, '3')

    # --- reception ------------------------------------------------------------
    def test_departments_crud(self):
        self.login('rec')
        r = self.client.post('/api/departments/', {'department_name': 'Neuro', 'description': 'Brain'}, format='json')
        self.assertEqual(r.status_code, 201)
        self.assertEqual(len(self.client.get('/api/departments/').data), 2)
        self.assertEqual(self.client.delete(f"/api/departments/{r.data['id']}/").status_code, 200)

    def test_register_patient_and_book_flow(self):
        self.login('rec')
        r = self.client.post('/api/patients/', {'pname': 'Zed', 'paddress': 'A', 'pnumber': '9999999999',
                                                'email': 'zed@x.com'}, format='json')
        self.assertEqual(r.status_code, 201)
        self.assertEqual(len(r.data['patient']['patient_id']), 8)
        self.assertEqual(mail.outbox[-1].to, ['zed@x.com'])
        bad = self.client.post('/api/patients/', {'pname': 'Z', 'paddress': 'A', 'pnumber': '9', 'email': 'nope'},
                               format='json')
        self.assertEqual(bad.data['detail'], 'Invalid email address!')

        when = (timezone.localtime() + timedelta(days=2)).strftime('%Y-%m-%dT10:00')
        a = self.client.post(f"/api/patients/{r.data['patient']['id']}/appointments/",
                             {'department': self.dept.id, 'doctor': self.doc.id, 'appointment_date': when},
                             format='json')
        self.assertEqual(a.status_code, 201, a.data)
        self.assertEqual(len(a.data['appointment']['token_number']), 6)

    def test_book_appointment_limit_of_five(self):
        self.login('rec')
        day = (timezone.localtime() + timedelta(days=3)).strftime('%Y-%m-%d')
        for hour in range(9, 14):
            r = self.client.post('/api/appointments/book/', {
                'patient_id': 'PAT00001', 'department': self.dept.id, 'doctor': self.doc.id,
                'appointment_date': f'{day}T{hour:02d}:00'}, format='json')
            self.assertEqual(r.status_code, 201, r.data)
        r = self.client.post('/api/appointments/book/', {
            'patient_id': 'PAT00001', 'department': self.dept.id, 'doctor': self.doc.id,
            'appointment_date': f'{day}T15:00'}, format='json')
        self.assertEqual(r.status_code, 400)
        self.assertIn('already has 5 appointments', r.data['detail'])
        r = self.client.post('/api/appointments/book/', {
            'patient_id': 'NOPE', 'department': self.dept.id, 'doctor': self.doc.id,
            'appointment_date': f'{day}T15:00'}, format='json')
        self.assertIn('Patient ID does not exist', r.data['detail'])
        # the schedule view reflects the same day: 5 booked, 0 free
        s = self.client.get('/api/schedule/', {'department': self.dept.id, 'doctor': self.doc.id, 'date': day})
        self.assertEqual(len(s.data['appointments']), 5)
        self.assertEqual(s.data['available_slots'], 0)
        self.assertEqual(len(s.data['doctors']), 2)

    def test_cancel_only_future_and_lookup(self):
        self.login('rec')
        future = Appointment.objects.create(patient=self.pat, department=self.dept, doctor=self.doc,
                                            token_number='111111', appointment_date=timezone.now() + timedelta(days=1))
        past = Appointment.objects.create(patient=self.pat, department=self.dept, doctor=self.doc,
                                          token_number='222222', appointment_date=timezone.now() - timedelta(days=1))
        lk = self.client.get('/api/patients/lookup/PAT00001/')
        self.assertEqual([a['id'] for a in lk.data['upcoming_appointments']], [future.id])
        self.assertEqual(self.client.post(f'/api/appointments/{past.id}/cancel/').data['detail'],
                         'Cannot cancel past appointments.')
        self.assertEqual(self.client.post(f'/api/appointments/{future.id}/cancel/').status_code, 200)
        self.assertEqual(self.client.get('/api/patients/lookup/MISSING/').status_code, 404)

    def test_get_doctors_public_and_filtered(self):
        r = self.client.get('/api/ajax/get_doctors/', {'dept_id': self.dept.id})  # public, like the original
        self.assertEqual({d['name'] for d in r.data['doctors']}, {'Dan D', 'Eve E'})
        self.login('rec')
        self.assertEqual(len(self.client.get('/api/doctors/', {'department': self.dept.id}).data), 2)

    # --- doctor ---------------------------------------------------------------
    def _appt(self, doctor=None, days=1, token='333333'):
        return Appointment.objects.create(patient=self.pat, department=self.dept, doctor=doctor or self.doc,
                                          token_number=token,
                                          appointment_date=timezone.now() + timedelta(days=days))

    def test_doctor_flow_consult_and_notifications(self):
        appt = self._appt()
        self.login('doc')
        me = self.client.get('/api/auth/me/')
        self.assertEqual(me.data['new_appointments_count'], 1)
        self.assertEqual(self.client.get('/api/doctor/profile/').data['department']['department_name'], 'Cardio')
        self.assertEqual(len(self.client.get('/api/doctor/notifications/').data['new_appointments']), 1)
        r = self.client.post(f'/api/appointments/{appt.id}/consultation/', {
            'illness': 'Flu', 'medicine_name': 'Paracetamol', 'consumption_time': 'morning'}, format='json')
        self.assertEqual(r.status_code, 201)
        self.assertTrue(self.client.get('/api/doctor/appointments/').data[0]['consulted'])
        self.assertEqual(self.client.get('/api/auth/me/').data['new_appointments_count'], 0)
        h = self.client.get('/api/doctor/patients/PAT00001/history/')
        self.assertEqual(h.data['consultations'][0]['illness'], 'Flu')
        pdf = self.client.get(f"/api/consultations/{r.data['consultation']['id']}/download/")
        self.assertEqual(pdf['Content-Type'], 'application/pdf')
        self.assertTrue(pdf.content.startswith(b'%PDF'))

    def test_doctor_search_rules(self):
        self.login('doc')
        self.assertEqual(self.client.get('/api/doctor/patients/NOPE/history/').status_code, 404)
        r = self.client.get('/api/doctor/patients/PAT00001/history/')
        self.assertEqual(r.data['detail'], 'No appointments found for this patient with the current doctor.')
        self.client.logout()
        self.login('rec')
        self.assertEqual(self.client.get('/api/doctor/patients/PAT00001/history/').status_code, 403)

    def test_reassign_and_consult_reassigned(self):
        self._appt()
        self._appt(token='444444')  # same patient twice -> listed once
        self.login('doc')
        self.assertEqual(len(self.client.get('/api/doctor/reassign/patients/').data), 1)
        r = self.client.post('/api/doctor/reassign/', {
            'patient': self.pat.id, 'new_doctor': self.doc2.id, 'department': self.dept.id,
            'reason': 'Specialist', 'illness': 'Flu', 'medicine_name': 'X', 'consumption_time': 'Morning'},
            format='json')
        self.assertEqual(r.status_code, 201)
        self.client.logout()
        self.login('doc2')
        lst = self.client.get('/api/doctor/reassigned/').data
        self.assertEqual(len(lst), 1)
        self.assertFalse(lst[0]['consulted'])
        rid = lst[0]['id']
        c = self.client.post(f'/api/doctor/reassigned/{rid}/consult/', {
            'illness': 'Flu', 'medicine_name': 'Y', 'consumption_time': 'evening'}, format='json')
        self.assertEqual(c.status_code, 201, c.data)
        self.assertTrue(Appointment.objects.filter(token_number=f'{rid}RS').exists())
        self.assertTrue(self.client.get('/api/doctor/reassigned/').data[0]['consulted'])
        again = self.client.post(f'/api/doctor/reassigned/{rid}/consult/', {
            'illness': 'Flu', 'medicine_name': 'Y', 'consumption_time': 'evening'}, format='json')
        self.assertEqual(again.status_code, 400)
        # a different doctor can't open it
        self.client.logout()
        self.login('doc')
        self.assertEqual(self.client.get(f'/api/doctor/reassigned/{rid}/').status_code, 404)

    # --- pharmacy -------------------------------------------------------------
    def test_medicine_crud_and_low_stock(self):
        self.login('pha')
        body = {'name': 'Aspirin', 'description': '', 'quantity': 5, 'price': '3.50', 'expiry_date': '2030-01-01'}
        r = self.client.post('/api/medicines/', body, format='json')
        self.assertEqual(r.status_code, 201, r.data)
        self.assertTrue(r.data['medicine']['is_low_stock'])
        self.assertEqual(self.client.post('/api/medicines/', body, format='json').data['detail'],
                         'Medicine with this name already exists.')
        mid = r.data['medicine']['id']
        body.update(quantity=50)
        u = self.client.put(f'/api/medicines/{mid}/', body, format='json')
        self.assertEqual(u.status_code, 200)
        self.assertFalse(u.data['medicine']['is_low_stock'])
        self.assertEqual(self.client.delete(f'/api/medicines/{mid}/').status_code, 200)

    def test_billing_reduces_stock_and_is_atomic(self):
        a = Medicine.objects.create(name='A', quantity=10, price=Decimal('2.00'), expiry_date='2030-01-01')
        b = Medicine.objects.create(name='B', quantity=1, price=Decimal('5.00'), expiry_date='2030-01-01')
        self.login('pha')
        r = self.client.post('/api/bills/', {'patient': self.pat.id, 'items': [
            {'medicine': a.id, 'quantity': 3}, {'medicine': b.id, 'quantity': 1}]}, format='json')
        self.assertEqual(r.status_code, 201, r.data)
        self.assertEqual(Decimal(r.data['total_amount']), Decimal('11.00'))
        a.refresh_from_db(); b.refresh_from_db()
        self.assertEqual((a.quantity, b.quantity), (7, 0))
        # second bill fails on B -> nothing changes, no bill kept, A's stock untouched
        before = Bill.objects.count()
        r = self.client.post('/api/bills/', {'patient': self.pat.id, 'items': [
            {'medicine': a.id, 'quantity': 2}, {'medicine': b.id, 'quantity': 1}]}, format='json')
        self.assertEqual(r.data['detail'], 'Not enough stock for B')
        a.refresh_from_db()
        self.assertEqual(a.quantity, 7)
        self.assertEqual(Bill.objects.count(), before)
        # detail / PDF / per-patient search
        bid = Bill.objects.first().id
        self.assertEqual(self.client.get(f'/api/bills/{bid}/').data['items'][0]['subtotal'], '6.00')
        self.assertTrue(self.client.get(f'/api/bills/{bid}/download/').content.startswith(b'%PDF'))
        s = self.client.get('/api/pharmacy/patients/PAT00001/bills/')
        self.assertEqual(len(s.data['bills']), 1)
        self.assertEqual(self.client.get('/api/pharmacy/patients/NOPE/bills/').status_code, 404)

    def test_prescriptions_lists(self):
        appt = self._appt()
        for i in range(4):
            Consultation.objects.create(appointment=appt, medicine_name=f'M{i}', illness='I', consumption_time='morning')
        self.login('pha')
        self.assertEqual(len(self.client.get('/api/pharmacy/prescriptions/').data), 4)
        recent = self.client.get('/api/pharmacy/prescriptions/recent/').data
        self.assertEqual([c['medicine_name'] for c in recent], ['M3', 'M2', 'M1'])

    # --- permission parity with the original ---------------------------------
    def test_public_endpoints_match_original(self):
        # no @login_required in the original -> still public in the API
        m = Medicine.objects.create(name='Pub', quantity=1, price=Decimal('1'), expiry_date='2030-01-01')
        self.assertEqual(self.client.get('/api/public/departments/').status_code, 200)
        bill = Bill.objects.create(patient=self.pat, total_amount=0)
        self.assertEqual(self.client.get(f'/api/bills/{bill.id}/download/').status_code, 200)
        self.assertEqual(self.client.delete(f'/api/medicines/{m.id}/').status_code, 200)
