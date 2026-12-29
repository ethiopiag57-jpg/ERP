"""
URL patterns for the accounts app.
"""
from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    GuestRegisterView,
    LoginView,
    LogoutView,
    ProfileView,
    ChangePasswordView,
    AdminUserListView,
    AdminUserDetailView,
    CreateUserFromEmployeeView,
    EmployeesWithoutAccountView,
    AssignRoleView,
    GoogleAuthView,
)
from .role_views import (
    RolePermissionsListView,
    RolePermissionDetailView,
    AvailablePermissionsView,
    PublicRolePermissionsView,
    MyPermissionsView,
)

urlpatterns = [
    # Guest auth
    path('google/',          GoogleAuthView.as_view(),    name='google-auth'),
    path('guest/register/', GuestRegisterView.as_view(), name='guest-register'),
    path('login/',          LoginView.as_view(),         name='login'),
    path('logout/',         LogoutView.as_view(),        name='logout'),
    path('token/refresh/',  TokenRefreshView.as_view(),  name='token-refresh'),

    # Own profile
    path('profile/',         ProfileView.as_view(),        name='profile'),
    path('change-password/', ChangePasswordView.as_view(), name='change-password'),

    # Admin user management
    path('admin/users/',      AdminUserListView.as_view(),         name='admin-user-list'),
    path('admin/users/<int:pk>/', AdminUserDetailView.as_view(),   name='admin-user-detail'),
    path('admin/employees-without-account/', EmployeesWithoutAccountView.as_view(), name='employees-without-account'),
    path('admin/create-from-employee/<str:employee_id>/', CreateUserFromEmployeeView.as_view(), name='create-from-employee'),
    path('admin/assign-role/<int:user_id>/', AssignRoleView.as_view(), name='assign-role'),

    # Role permissions management (admin only)
    path('admin/role-permissions/', RolePermissionsListView.as_view(), name='role-permissions-list'),
    path('admin/role-permissions/<str:role>/', RolePermissionDetailView.as_view(), name='role-permission-detail'),
    path('admin/available-permissions/', AvailablePermissionsView.as_view(), name='available-permissions'),

    # Public / user-facing permission endpoints
    path('role-permissions/public/', PublicRolePermissionsView.as_view(), name='role-permissions-public'),
    path('my-permissions/',          MyPermissionsView.as_view(),         name='my-permissions'),
]