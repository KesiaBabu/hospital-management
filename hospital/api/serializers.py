from rest_framework import serializers

from hospital.models import (
    Appointment, Bill, BillItem, Consultation, CustomUser, Department,
    Medicine, PatientReassignment, patient,
)
from .auth import role_of


class DepartmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Department
        fields = ['id', 'department_name', 'description']


class PatientSerializer(serializers.ModelSerializer):
    class Meta:
        model = patient
        fields = ['id', 'patient_id', 'patient_name', 'patient_address',
                  'mobile_number', 'email']


class UserSerializer(serializers.ModelSerializer):
    """The logged-in user, as returned by login / me."""
    full_name = serializers.SerializerMethodField()
    role = serializers.SerializerMethodField()

    class Meta:
        model = CustomUser
        fields = ['id', 'username', 'first_name', 'last_name', 'full_name',
                  'email', 'user_type', 'role']

    def get_full_name(self, obj):
        return obj.get_full_name()

    def get_role(self, obj):
        return role_of(obj)


class DoctorBriefSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()

    class Meta:
        model = CustomUser
        fields = ['id', 'username', 'full_name']

    def get_full_name(self, obj):
        return obj.get_full_name()


class DoctorSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()
    department = serializers.SerializerMethodField()

    class Meta:
        model = CustomUser
        fields = ['id', 'username', 'first_name', 'last_name', 'full_name',
                  'email', 'department']

    def get_full_name(self, obj):
        return obj.get_full_name()

    def get_department(self, obj):
        details = obj.userdetails_set.select_related('department').first()
        if details and details.department:
            return DepartmentSerializer(details.department).data
        return None


class AppointmentSerializer(serializers.ModelSerializer):
    patient = PatientSerializer(read_only=True)
    department = DepartmentSerializer(read_only=True)
    doctor = DoctorBriefSerializer(read_only=True)
    consulted = serializers.SerializerMethodField()

    class Meta:
        model = Appointment
        fields = ['id', 'token_number', 'appointment_date', 'patient',
                  'department', 'doctor', 'consulted']

    def get_consulted(self, obj):
        return obj.consultation_set.exists()


class ConsultationSerializer(serializers.ModelSerializer):
    appointment = serializers.SerializerMethodField()

    class Meta:
        model = Consultation
        fields = ['id', 'timestamp', 'illness', 'medicine_name',
                  'consumption_time', 'appointment']

    def get_appointment(self, obj):
        a = obj.appointment
        return {
            'id': a.id,
            'token_number': a.token_number,
            'appointment_date': serializers.DateTimeField().to_representation(a.appointment_date),
            'patient': PatientSerializer(a.patient).data,
            'department': DepartmentSerializer(a.department).data,
            'doctor': DoctorBriefSerializer(a.doctor).data,
        }


class ReassignmentSerializer(serializers.ModelSerializer):
    patient = PatientSerializer(read_only=True)
    current_doctor = DoctorBriefSerializer(read_only=True)
    new_doctor = DoctorBriefSerializer(read_only=True)
    department = DepartmentSerializer(read_only=True)
    consulted = serializers.SerializerMethodField()

    class Meta:
        model = PatientReassignment
        fields = ['id', 'patient', 'current_doctor', 'new_doctor', 'department',
                  'illness', 'medicine_name', 'consumption_time',
                  'reassignment_date', 'reason', 'consulted']

    def get_consulted(self, obj):
        # Same rule as hospital.views.reassigned_details
        token = str(obj.id) + 'RS'
        return Appointment.objects.filter(
            token_number=token, consultation__isnull=False).exists()


class MedicineSerializer(serializers.ModelSerializer):
    is_low_stock = serializers.SerializerMethodField()

    class Meta:
        model = Medicine
        fields = ['id', 'name', 'description', 'quantity', 'price',
                  'expiry_date', 'added_on', 'is_low_stock']
        read_only_fields = ['id', 'added_on', 'is_low_stock']
        # Uniqueness is checked in the view so the original message is kept.
        extra_kwargs = {
            'name': {'validators': []},
            'description': {'required': False, 'allow_blank': True},
        }

    def get_is_low_stock(self, obj):
        return obj.is_low_stock()


class BillItemSerializer(serializers.ModelSerializer):
    medicine = serializers.SerializerMethodField()
    subtotal = serializers.SerializerMethodField()

    class Meta:
        model = BillItem
        fields = ['id', 'medicine', 'quantity', 'price', 'subtotal']

    def get_medicine(self, obj):
        return {'id': obj.medicine_id, 'name': obj.medicine.name}

    def get_subtotal(self, obj):
        return str(obj.price * obj.quantity)


class BillSerializer(serializers.ModelSerializer):
    patient = PatientSerializer(read_only=True)
    items = BillItemSerializer(many=True, read_only=True)

    class Meta:
        model = Bill
        fields = ['id', 'patient', 'created_at', 'total_amount', 'items']
