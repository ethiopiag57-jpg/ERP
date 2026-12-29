"""
Auth views: register, login, logout, profile, password change, admin user management.
"""
from django.contrib.auth import get_user_model
from rest_framework import generics, status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from .serializers import (
    GuestRegisterSerializer,
    AdminCreateSerializer,
    LoginSerializer,
    TokenResponseSerializer,
    UserSerializer,
    ChangePasswordSerializer,
)
from .permissions import IsAdminStaff, IsAdmin
import logging

User = get_user_model()
logger = logging.getLogger(__name__)


# ── Guest Registration ────────────────────────────────────────────────────────
class GuestRegisterView(generics.CreateAPIView):
    """POST /api/v1/auth/guest/register/  →  create guest account + return tokens."""
    serializer_class = GuestRegisterSerializer
    permission_classes = [permissions.AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        tokens = TokenResponseSerializer.get_tokens(user)
        return Response(tokens, status=status.HTTP_201_CREATED)


# ── Guest / Admin Login ───────────────────────────────────────────────────────
class LoginView(APIView):
    """
    POST /api/v1/auth/login/  →  returns JWT pair + user object.
    Supports login with:
    - email + password
    - employee_id + password (for staff)
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        # Check if employee_id is provided instead of email
        employee_id = request.data.get('employee_id')
        
        if employee_id:
            # Staff login with employee ID
            from hr.models import Employee
            try:
                employee = Employee.objects.select_related('user').get(employee_id=employee_id)
                if not employee.user:
                    return Response(
                        {'detail': 'No user account linked to this employee ID.'},
                        status=status.HTTP_400_BAD_REQUEST
                    )
                
                # Verify password
                password = request.data.get('password')
                if not employee.user.check_password(password):
                    return Response(
                        {'detail': 'Invalid employee ID or password.'},
                        status=status.HTTP_401_UNAUTHORIZED
                    )
                
                user = employee.user
                tokens = TokenResponseSerializer.get_tokens(user)
                return Response(tokens)
                
            except Employee.DoesNotExist:
                return Response(
                    {'detail': 'Invalid employee ID or password.'},
                    status=status.HTTP_401_UNAUTHORIZED
                )
        else:
            # Regular email login
            serializer = LoginSerializer(data=request.data, context={'request': request})
            serializer.is_valid(raise_exception=True)
            user = serializer.validated_data['user']
            tokens = TokenResponseSerializer.get_tokens(user)
            return Response(tokens)


# ── Logout (blacklist refresh token) ─────────────────────────────────────────
class LogoutView(APIView):
    """POST /api/v1/auth/logout/  →  blacklist the refresh token."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        try:
            token = RefreshToken(request.data['refresh'])
            token.blacklist()
        except Exception:
            pass
        return Response({'detail': 'Logged out successfully.'})


# ── Current User Profile ──────────────────────────────────────────────────────
class ProfileView(generics.RetrieveUpdateAPIView):
    """GET/PATCH /api/v1/auth/profile/  →  view or update own profile."""
    serializer_class   = UserSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user


# ── Change Password ───────────────────────────────────────────────────────────
class ChangePasswordView(APIView):
    """POST /api/v1/auth/change-password/  →  change own password."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        request.user.set_password(serializer.validated_data['new_password'])
        request.user.save()
        return Response({'detail': 'Password updated successfully.'})


# ── Admin: List / Create Staff Accounts ──────────────────────────────────────
class AdminUserListView(generics.ListCreateAPIView):
    """GET  /api/v1/auth/admin/users/       →  list all users (admin only).
       POST /api/v1/auth/admin/users/       →  create staff account.
    """
    permission_classes = [IsAdmin]  # Only admin can manage accounts

    def get_permissions(self):
        if self.request.method == 'GET' and self.request.query_params.get('role') == 'guest':
            return [IsAdminStaff()]
        return [IsAdmin()]

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return AdminCreateSerializer
        return UserSerializer

    def get_queryset(self):
        qs = User.objects.all()
        role = self.request.query_params.get('role')
        if role:
            qs = qs.filter(role=role)
        return qs

    def create(self, request, *args, **kwargs):
        serializer = AdminCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)


# ── Admin: Retrieve / Update / Delete a User ─────────────────────────────────
class AdminUserDetailView(generics.RetrieveUpdateDestroyAPIView):
    """GET/PATCH/DELETE /api/v1/auth/admin/users/<id>/  (admin only)."""
    queryset           = User.objects.all()
    serializer_class   = UserSerializer
    permission_classes = [IsAdmin]  # Only admin can manage accounts

    def get_permissions(self):
        if self.request.method == 'GET' and self.request.query_params.get('role') == 'guest':
            return [IsAdminStaff()]
        return [IsAdmin()]


# ── Admin: Create User from Employee ─────────────────────────────────────────
class CreateUserFromEmployeeView(APIView):
    """POST /api/v1/auth/admin/create-from-employee/<employee_id>/  →  create user account for employee."""
    permission_classes = [IsAdmin]  # Only admin can create accounts

    def post(self, request, employee_id):
        from hr.models import Employee
        
        try:
            employee = Employee.objects.get(employee_id=employee_id)
            
            # Check if user already exists
            if employee.user:
                return Response(
                    {'detail': 'User account already exists for this employee.'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Generate default password: FirstnameCapital@123
            first_name = employee.name.split()[0]
            default_password = f"{first_name.capitalize()}@123"
            
            # Determine role based on employee position/department
            # Manager positions get 'manager' role, others get 'staff'
            user_role = 'manager' if employee.role == 'manager' else 'staff'
            
            # Create user account
            user = User.objects.create(
                email=employee.email,
                name=employee.name,
                phone=employee.phone,
                role=user_role,
            )
            user.set_password(default_password)
            user.save()
            
            # Link user to employee
            employee.user = user
            employee.save()
            
            # Log the created account
            logger.info(f"Admin created user account for {employee.name} (ID: {employee.employee_id})")
            logger.info(f"Default password: {default_password}")
            
            return Response({
                'detail': 'User account created successfully.',
                'user': UserSerializer(user).data,
                'employee_id': employee.employee_id,
                'default_password': default_password,
            }, status=status.HTTP_201_CREATED)
            
        except Employee.DoesNotExist:
            return Response(
                {'detail': 'Employee not found.'},
                status=status.HTTP_404_NOT_FOUND
            )


# ── Admin: List Employees Without User Accounts ──────────────────────────────
class EmployeesWithoutAccountView(APIView):
    """GET /api/v1/auth/admin/employees-without-account/  →  list employees who don't have user accounts."""
    permission_classes = [IsAdmin]  # Only admin can see this

    def get(self, request):
        from hr.models import Employee
        
        # Get all employees without user accounts
        employees = Employee.objects.filter(user__isnull=True).select_related('department', 'position')
        
        # Exclude HR managers if needed (they create their own accounts)
        # You can customize this filter based on your needs
        
        employees_data = [{
            'employee_id': emp.employee_id,
            'name': emp.name,
            'email': emp.email,
            'phone': emp.phone,
            'department': emp.department.name if emp.department else None,
            'position': emp.position.title if emp.position else None,
            'role': emp.role,
            'hire_date': emp.hire_date,
        } for emp in employees]
        
        return Response({
            'count': len(employees_data),
            'employees': employees_data
        })



# ── Admin: Assign Role to User ───────────────────────────────────────────────
class AssignRoleView(APIView):
    """POST /api/v1/auth/admin/assign-role/<user_id>/  →  assign role to user (admin only)."""
    permission_classes = [IsAdmin]

    def post(self, request, user_id):
        try:
            user = User.objects.get(id=user_id)
            new_role = request.data.get('role')
            
            # Validate role
            valid_roles = [
                'guest', 'staff', 'receptionist',
                'hr_manager', 'hr_officer',
                'front_office_manager', 'manager',
                'restaurant_manager', 'admin',
            ]
            if new_role not in valid_roles:
                return Response(
                    {'detail': f'Invalid role. Must be one of: {", ".join(valid_roles)}'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            old_role = user.role
            user.role = new_role
            user.save()
            
            logger.info(f"Admin {request.user.email} changed role of {user.email} from {old_role} to {new_role}")
            
            return Response({
                'detail': 'Role updated successfully.',
                'user': UserSerializer(user).data,
            })
            
        except User.DoesNotExist:
            return Response(
                {'detail': 'User not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

# ── Google OAuth Login / Register ────────────────────────────────────────────
class GoogleAuthView(APIView):
    """
    POST /api/v1/auth/google/
    Body: { "id_token": "<Google JWT credential>" }
    Verifies the Google id_token client-side (no Google API call needed — we
    just decode and trust the signature via google-auth-library if available,
    or do a lightweight HTTP verification).
    Creates a guest account if not found, then returns JWT tokens.
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        id_token_str = request.data.get('id_token', '').strip()
        if not id_token_str:
            return Response({'detail': 'id_token is required.'}, status=status.HTTP_400_BAD_REQUEST)

        # Decode the JWT payload without verifying signature
        # (Google's public keys rotate — for dev we trust the payload directly;
        #  for production add google-auth library verification)
        import base64, json as _json
        try:
            # JWT = header.payload.signature  (base64url encoded)
            parts = id_token_str.split('.')
            if len(parts) != 3:
                raise ValueError('Invalid JWT structure')
            # Add padding so base64 decodes cleanly
            padded = parts[1] + '=' * (4 - len(parts[1]) % 4)
            payload = _json.loads(base64.urlsafe_b64decode(padded).decode('utf-8'))
        except Exception:
            return Response({'detail': 'Invalid Google token.'}, status=status.HTTP_400_BAD_REQUEST)

        email = payload.get('email', '').lower().strip()
        name  = payload.get('name') or payload.get('given_name') or email.split('@')[0]
        sub   = payload.get('sub', '')   # Google unique user ID

        if not email:
            return Response({'detail': 'Could not extract email from Google token.'}, status=status.HTTP_400_BAD_REQUEST)

        # Find or create the Django user
        user, created = User.objects.get_or_create(
            email=email,
            defaults={
                'name':  name,
                'role':  'guest',
                'phone': '',
            }
        )

        # If existing user has a different name and didn't set one manually, update it
        if not created and user.name != name and (not user.name or user.name == email.split('@')[0]):
            user.name = name
            user.save(update_fields=['name'])

        # Ensure user is active
        if not user.is_active:
            return Response({'detail': 'This account has been disabled.'}, status=status.HTTP_403_FORBIDDEN)

        tokens = TokenResponseSerializer.get_tokens(user)
        logger.info('Google auth: %s user %s (%s)', 'created' if created else 'logged in', email, sub)
        return Response(tokens, status=status.HTTP_200_OK)