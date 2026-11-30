"""
Optional helper for local development:  python manage.py seed_demo

Creates (only if missing) one reception, one doctor and one pharmacy account plus a
couple of departments and medicines, so you can log into the new frontend straight
away. It never modifies or deletes existing data. Do not use these accounts in production.
"""
from datetime import date, timedelta

from django.core.management.base import BaseCommand

from hospital.models import CustomUser, Department, Medicine, userdetails

PASSWORD = 'Demo@12345'


class Command(BaseCommand):
    help = 'Create demo accounts (reception / doctor / pharmacy) and sample data for local development.'

    def handle(self, *args, **options):
        cardio, _ = Department.objects.get_or_create(
            department_name='Cardiology', defaults={'description': 'Heart and blood vessels'})
        Department.objects.get_or_create(
            department_name='General Medicine', defaults={'description': 'Primary and general care'})

        def make_user(username, user_type, first, last, **extra):
            user = CustomUser.objects.filter(username=username).first()
            if user:
                return user, False
            user = CustomUser.objects.create_user(
                username=username, password=PASSWORD, first_name=first, last_name=last,
                email=f'{username}@example.com', user_type=user_type, **extra)
            return user, True

        reception, c1 = make_user('reception_demo', '1', 'Riya', 'Reception')
        doctor, c2 = make_user('doctor_demo', '2', 'Arjun', 'Mehta')
        pharmacist, c3 = make_user('pharmacy_demo', '3', 'Priya', 'Pharma')
        if c2:
            userdetails.objects.create(user=doctor, number='9876543210', department=cardio)
        if c3:
            userdetails.objects.create(user=pharmacist, number='9123456780')

        for name, qty, price in [('Paracetamol 500mg', 120, '2.50'),
                                 ('Amoxicillin 250mg', 8, '12.00'),
                                 ('Cetirizine 10mg', 60, '4.25')]:
            Medicine.objects.get_or_create(name=name, defaults={
                'description': 'Demo stock', 'quantity': qty, 'price': price,
                'expiry_date': date.today() + timedelta(days=365)})

        self.stdout.write(self.style.SUCCESS('Demo data ready.'))
        self.stdout.write(f'  reception_demo / {PASSWORD}  (Reception)')
        self.stdout.write(f'  doctor_demo    / {PASSWORD}  (Doctor)')
        self.stdout.write(f'  pharmacy_demo  / {PASSWORD}  (Pharmacy)')
